create extension if not exists pgcrypto;

create table if not exists public.players (
  tg_id bigint primary key,
  username text,
  title text not null default 'Хранитель легенд',
  wallet_address text,
  balance_usd numeric(12, 2) not null default 1.10 check (balance_usd >= 0),
  unopened_chests integer not null default 2 check (unopened_chests >= 0),
  pass_level integer not null default 30 check (pass_level >= 0),
  album_owned integer not null default 30 check (album_owned >= 0),
  album_total integer not null default 48 check (album_total >= album_owned),
  login_day integer not null default 4 check (login_day >= 1),
  claimed_days integer[] not null default array[1, 2, 3],
  chest_next_at timestamptz not null default (now() + interval '3 hours 42 minutes'),
  forge_free_slots integer not null default 3 check (forge_free_slots >= 0),
  sound_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.player_cards (
  id uuid primary key default gen_random_uuid(),
  tg_id bigint not null references public.players(tg_id) on delete cascade,
  name text not null,
  rank integer not null check (rank between 1 and 20),
  rarity text not null check (rarity in ('обычная', 'редкая', 'эпическая', 'легендарная')),
  power integer not null check (power >= 0),
  in_squad boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.player_case_counts (
  tg_id bigint not null references public.players(tg_id) on delete cascade,
  case_id text not null check (case_id in ('rare', 'epic', 'legendary')),
  quantity integer not null check (quantity >= 0),
  primary key (tg_id, case_id)
);

create table if not exists public.auction_lots (
  id uuid primary key default gen_random_uuid(),
  seller_tg_id bigint not null references public.players(tg_id),
  card_id uuid not null references public.player_cards(id),
  start_price numeric(12, 2) not null check (start_price > 0),
  current_bid numeric(12, 2) not null check (current_bid >= start_price),
  buyout_price numeric(12, 2) check (buyout_price is null or buyout_price >= start_price),
  highest_bidder_tg_id bigint references public.players(tg_id),
  status text not null default 'active' check (status in ('active', 'sold', 'completed', 'cancelled')),
  ends_at timestamptz not null
);

create table if not exists public.raid_bosses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  division text not null,
  hp_current bigint not null check (hp_current >= 0),
  hp_max bigint not null check (hp_max > 0 and hp_current <= hp_max),
  ends_at timestamptz not null
);

create table if not exists public.raid_hits (
  id uuid primary key default gen_random_uuid(),
  boss_id uuid not null references public.raid_bosses(id) on delete cascade,
  tg_id bigint not null references public.players(tg_id) on delete cascade,
  damage bigint not null check (damage > 0),
  created_at timestamptz not null default now()
);

create index if not exists player_cards_by_owner on public.player_cards(tg_id);
create index if not exists auction_lots_active_by_end on public.auction_lots(status, ends_at);
create index if not exists raid_hits_by_player_and_time on public.raid_hits(tg_id, created_at desc);
create index if not exists raid_hits_by_boss_and_time on public.raid_hits(boss_id, created_at desc);

alter table public.players enable row level security;
alter table public.player_cards enable row level security;
alter table public.player_case_counts enable row level security;
alter table public.auction_lots enable row level security;
alter table public.raid_bosses enable row level security;
alter table public.raid_hits enable row level security;

revoke all on public.players, public.player_cards, public.player_case_counts, public.auction_lots, public.raid_bosses, public.raid_hits from anon, authenticated;
grant select on public.players, public.player_cards, public.player_case_counts, public.auction_lots, public.raid_bosses, public.raid_hits to anon, authenticated;

drop policy if exists "Players can read their own profile" on public.players;
create policy "Players can read their own profile"
  on public.players for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'telegram_id') = tg_id::text);

drop policy if exists "Players can read their own cards" on public.player_cards;
create policy "Players can read their own cards"
  on public.player_cards for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'telegram_id') = tg_id::text);

drop policy if exists "Players can read their own case counts" on public.player_case_counts;
create policy "Players can read their own case counts"
  on public.player_case_counts for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'telegram_id') = tg_id::text);

drop policy if exists "Auction lots can be read" on public.auction_lots;
create policy "Auction lots can be read"
  on public.auction_lots for select to anon, authenticated
  using (status in ('active', 'sold', 'completed'));

drop policy if exists "Raid bosses can be read" on public.raid_bosses;
create policy "Raid bosses can be read"
  on public.raid_bosses for select to anon, authenticated
  using (true);

drop policy if exists "Raid hits can be read" on public.raid_hits;
create policy "Raid hits can be read"
  on public.raid_hits for select to anon, authenticated
  using (true);

create or replace function public.claim_login_reward(p_tg_id bigint, p_day integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  player_row public.players%rowtype;
begin
  select * into player_row from public.players where tg_id = p_tg_id for update;
  if not found or p_day <> player_row.login_day or p_day = any(player_row.claimed_days) then
    return jsonb_build_object('success', false);
  end if;

  update public.players
  set unopened_chests = unopened_chests + 1,
      claimed_days = array_append(claimed_days, p_day),
      updated_at = now()
  where tg_id = p_tg_id
  returning * into player_row;

  return jsonb_build_object(
    'success', true,
    'unopened_chests', player_row.unopened_chests,
    'claimed_days', player_row.claimed_days
  );
end;
$$;

create or replace function public.spend_player_balance(p_tg_id bigint, p_amount numeric)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_balance numeric(12, 2);
begin
  if p_amount is null or p_amount <= 0 or p_amount > 1000000 then
    raise exception 'Invalid amount';
  end if;

  update public.players
  set balance_usd = balance_usd - p_amount,
      updated_at = now()
  where tg_id = p_tg_id and balance_usd >= p_amount
  returning balance_usd into updated_balance;

  if not found then
    raise exception 'Insufficient balance or unknown player';
  end if;
  return updated_balance;
end;
$$;

create or replace function public.open_player_cases(p_tg_id bigint, p_case_id text, p_amount integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  player_row public.players%rowtype;
  case_quantity integer := 0;
  case_price numeric(12, 2) := 0;
  roll_value numeric;
  drop_rarity text;
  drop_name text;
  drop_rank integer;
  drop_power integer;
  drop_row public.player_cards%rowtype;
  drop_cards jsonb := '[]'::jsonb;
begin
  if p_amount not in (1, 5) or p_case_id not in ('free', 'rare', 'epic', 'legendary') then
    raise exception 'Invalid case selection';
  end if;

  select * into player_row from public.players where tg_id = p_tg_id for update;
  if not found then
    raise exception 'Unknown player';
  end if;

  if p_case_id = 'free' then
    if player_row.unopened_chests < p_amount then
      raise exception 'Not enough free chests';
    end if;
    update public.players
    set unopened_chests = unopened_chests - p_amount, updated_at = now()
    where tg_id = p_tg_id
    returning * into player_row;
  else
    case p_case_id
      when 'rare' then case_price := 0.20;
      when 'epic' then case_price := 0.45;
      when 'legendary' then case_price := 0.95;
    end case;

    select quantity into case_quantity
    from public.player_case_counts
    where tg_id = p_tg_id and case_id = p_case_id
    for update;
    if not found or case_quantity < p_amount then
      raise exception 'Not enough cases';
    end if;
    if player_row.balance_usd < case_price * p_amount then
      raise exception 'Insufficient balance';
    end if;

    update public.players
    set balance_usd = balance_usd - case_price * p_amount, updated_at = now()
    where tg_id = p_tg_id
    returning * into player_row;
    update public.player_case_counts
    set quantity = quantity - p_amount
    where tg_id = p_tg_id and case_id = p_case_id
    returning quantity into case_quantity;
  end if;

  for case_index in 1..p_amount loop
    roll_value := random() * 100;
    if p_case_id = 'free' then
      drop_rarity := case when roll_value < 70 then 'обычная' when roll_value < 94 then 'редкая' when roll_value < 99 then 'эпическая' else 'легендарная' end;
    elsif p_case_id = 'rare' then
      drop_rarity := case when roll_value < 35 then 'обычная' when roll_value < 85 then 'редкая' when roll_value < 98 then 'эпическая' else 'легендарная' end;
    elsif p_case_id = 'epic' then
      drop_rarity := case when roll_value < 10 then 'обычная' when roll_value < 48 then 'редкая' when roll_value < 93 then 'эпическая' else 'легендарная' end;
    else
      drop_rarity := case when roll_value < 2 then 'обычная' when roll_value < 20 then 'редкая' when roll_value < 70 then 'эпическая' else 'легендарная' end;
    end if;

    case drop_rarity
      when 'обычная' then
        drop_name := (array['Пепельный рыцарь', 'Сторож руин', 'Костяной страж'])[1 + floor(random() * 3)::integer];
        drop_rank := 3;
      when 'редкая' then
        drop_name := (array['Ведьма топи', 'Ночной охотник', 'Сумрачный клинок'])[1 + floor(random() * 3)::integer];
        drop_rank := 3 + floor(random() * 2)::integer;
      when 'эпическая' then
        drop_name := (array['Хранитель льда', 'Железный оракул', 'Палач бездны'])[1 + floor(random() * 3)::integer];
        drop_rank := 4 + floor(random() * 2)::integer;
      else
        drop_name := (array['Рыцарь ужаса', 'Король пепла', 'Владыка теней'])[1 + floor(random() * 3)::integer];
        drop_rank := 6 + floor(random() * 3)::integer;
    end case;
    drop_power := 70 + drop_rank * 24 + floor(random() * 31)::integer;

    insert into public.player_cards (tg_id, name, rank, rarity, power)
    values (p_tg_id, drop_name, drop_rank, drop_rarity, drop_power)
    returning * into drop_row;
    drop_cards := drop_cards || jsonb_build_array(jsonb_build_object(
      'id', drop_row.id,
      'name', drop_row.name,
      'rank', drop_row.rank,
      'rarity', drop_row.rarity,
      'power', drop_row.power,
      'in_squad', drop_row.in_squad,
      'created_at', drop_row.created_at
    ));
  end loop;

  return jsonb_build_object(
    'balance_usd', player_row.balance_usd,
    'unopened_chests', player_row.unopened_chests,
    'case_quantity', case_quantity,
    'cards', drop_cards
  );
end;
$$;

create or replace function public.place_auction_bid(p_tg_id bigint, p_lot_id uuid, p_bid_amount numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  lot_row public.auction_lots%rowtype;
begin
  select * into lot_row from public.auction_lots where id = p_lot_id for update;
  if not found
    or lot_row.status <> 'active'
    or lot_row.ends_at <= now()
    or lot_row.seller_tg_id = p_tg_id
    or p_bid_amount < lot_row.current_bid + 0.01
  then
    raise exception 'Auction lot is unavailable or bid is too low';
  end if;

  update public.auction_lots
  set current_bid = p_bid_amount,
      highest_bidder_tg_id = p_tg_id
  where id = p_lot_id
  returning * into lot_row;

  return jsonb_build_object(
    'id', lot_row.id,
    'current_bid', lot_row.current_bid,
    'highest_bidder_tg_id', lot_row.highest_bidder_tg_id
  );
end;
$$;

create or replace function public.record_raid_hit(p_tg_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  boss_row public.raid_bosses%rowtype;
  hit_damage bigint;
  hit_count integer;
begin
  select count(*) into hit_count
  from public.raid_hits
  where tg_id = p_tg_id
    and created_at >= date_trunc('week', now());

  if hit_count >= 5 then
    raise exception 'Weekly raid hits are exhausted';
  end if;

  select * into boss_row
  from public.raid_bosses
  where hp_current > 0 and ends_at > now()
  order by ends_at asc
  limit 1
  for update;

  if not found then
    raise exception 'No active raid boss';
  end if;

  select coalesce(sum(power), 100)::bigint into hit_damage
  from public.player_cards
  where tg_id = p_tg_id and in_squad = true;
  hit_damage := greatest(hit_damage, 1);

  update public.raid_bosses
  set hp_current = greatest(0, hp_current - hit_damage)
  where id = boss_row.id
  returning * into boss_row;

  insert into public.raid_hits (boss_id, tg_id, damage)
  values (boss_row.id, p_tg_id, hit_damage);

  return jsonb_build_object(
    'damage', hit_damage,
    'hp_current', boss_row.hp_current,
    'hp_max', boss_row.hp_max
  );
end;
$$;

revoke all on function public.claim_login_reward(bigint, integer) from public, anon, authenticated;
revoke all on function public.spend_player_balance(bigint, numeric) from public, anon, authenticated;
revoke all on function public.open_player_cases(bigint, text, integer) from public, anon, authenticated;
revoke all on function public.place_auction_bid(bigint, uuid, numeric) from public, anon, authenticated;
revoke all on function public.record_raid_hit(bigint) from public, anon, authenticated;
grant execute on function public.claim_login_reward(bigint, integer) to service_role;
grant execute on function public.spend_player_balance(bigint, numeric) to service_role;
grant execute on function public.open_player_cases(bigint, text, integer) to service_role;
grant execute on function public.place_auction_bid(bigint, uuid, numeric) to service_role;
grant execute on function public.record_raid_hit(bigint) to service_role;
