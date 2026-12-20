create table if not exists public.api_rate_limits (
  scope text not null,
  request_key text not null,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  primary key (scope, request_key)
);

alter table public.api_rate_limits enable row level security;
revoke all on public.api_rate_limits from public, anon, authenticated;

create or replace function public.consume_api_rate_limit(
  p_scope text,
  p_request_key text,
  p_limit integer,
  p_window_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  request_row public.api_rate_limits%rowtype;
  window_end timestamptz;
begin
  if p_scope is null or p_scope = ''
    or p_request_key is null or p_request_key = ''
    or p_limit < 1
    or p_window_seconds < 1
  then
    raise exception 'Invalid rate limit parameters';
  end if;

  insert into public.api_rate_limits (scope, request_key, window_started_at, request_count)
  values (p_scope, p_request_key, now(), 1)
  on conflict (scope, request_key) do update
  set window_started_at = case
        when public.api_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now()
          then now()
        else public.api_rate_limits.window_started_at
      end,
      request_count = case
        when public.api_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now()
          then 1
        else public.api_rate_limits.request_count + 1
      end
  returning * into request_row;

  window_end := request_row.window_started_at + make_interval(secs => p_window_seconds);
  return jsonb_build_object(
    'allowed', request_row.request_count <= p_limit,
    'retry_after', greatest(1, ceil(extract(epoch from window_end - now()))::integer)
  );
end;
$$;

revoke all on function public.consume_api_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_api_rate_limit(text, text, integer, integer) to service_role;

update public.auction_lots
set current_bid = start_price,
    highest_bidder_tg_id = null
where status = 'active';

create or replace function public.create_auction_lot(
  p_tg_id bigint,
  p_card_id uuid,
  p_start_price numeric,
  p_buyout_price numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  card_row public.player_cards%rowtype;
  lot_row public.auction_lots%rowtype;
begin
  if p_start_price is null
    or p_start_price <= 0
    or p_start_price > 1000000
    or p_start_price <> round(p_start_price, 2)
    or (p_buyout_price is not null and (
      p_buyout_price <= p_start_price
      or p_buyout_price > 1000000
      or p_buyout_price <> round(p_buyout_price, 2)
    ))
  then
    return jsonb_build_object('success', false, 'code', 'INVALID_LISTING');
  end if;

  select * into card_row
  from public.player_cards
  where id = p_card_id
  for update;
  if not found then
    return jsonb_build_object('success', false, 'code', 'CARD_NOT_FOUND');
  end if;
  if card_row.tg_id <> p_tg_id then
    return jsonb_build_object('success', false, 'code', 'CARD_NOT_OWNED');
  end if;
  if card_row.in_squad then
    return jsonb_build_object('success', false, 'code', 'CARD_IN_SQUAD');
  end if;
  if exists (
    select 1 from public.auction_lots
    where card_id = p_card_id and status = 'active'
  ) then
    return jsonb_build_object('success', false, 'code', 'CARD_ALREADY_LISTED');
  end if;

  insert into public.auction_lots (
    seller_tg_id,
    card_id,
    start_price,
    current_bid,
    buyout_price,
    ends_at
  )
  values (
    p_tg_id,
    p_card_id,
    p_start_price,
    p_start_price,
    p_buyout_price,
    now() + interval '24 hours'
  )
  returning * into lot_row;

  return jsonb_build_object(
    'success', true,
    'id', lot_row.id,
    'card_id', lot_row.card_id,
    'ends_at', lot_row.ends_at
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
  bidder_balance numeric(12, 2);
  required_balance numeric(12, 2);
  locked_player_id bigint;
begin
  if p_bid_amount is null
    or p_bid_amount <= 0
    or p_bid_amount > 1000000
    or p_bid_amount <> round(p_bid_amount, 2)
  then
    return jsonb_build_object('success', false, 'code', 'INVALID_BID');
  end if;

  select * into lot_row
  from public.auction_lots
  where id = p_lot_id
  for update;
  if not found then
    return jsonb_build_object('success', false, 'code', 'LOT_NOT_FOUND');
  end if;
  if lot_row.status <> 'active' or lot_row.ends_at <= now() or lot_row.seller_tg_id = p_tg_id then
    return jsonb_build_object('success', false, 'code', 'LOT_UNAVAILABLE');
  end if;
  if p_bid_amount < lot_row.current_bid + 0.01 then
    return jsonb_build_object('success', false, 'code', 'BID_TOO_LOW');
  end if;
  if lot_row.buyout_price is not null and p_bid_amount >= lot_row.buyout_price then
    return jsonb_build_object('success', false, 'code', 'USE_BUYOUT');
  end if;

  for locked_player_id in
    select player_id
    from unnest(array[p_tg_id, lot_row.highest_bidder_tg_id]) as ids(player_id)
    where player_id is not null
    order by player_id
  loop
    perform 1 from public.players where tg_id = locked_player_id for update;
  end loop;

  required_balance := case
    when lot_row.highest_bidder_tg_id = p_tg_id then p_bid_amount - lot_row.current_bid
    else p_bid_amount
  end;
  select balance_usd into bidder_balance
  from public.players
  where tg_id = p_tg_id;
  if not found then
    return jsonb_build_object('success', false, 'code', 'PLAYER_NOT_FOUND');
  end if;
  if bidder_balance < required_balance then
    return jsonb_build_object('success', false, 'code', 'INSUFFICIENT_BALANCE');
  end if;

  if lot_row.highest_bidder_tg_id is not null and lot_row.highest_bidder_tg_id <> p_tg_id then
    update public.players
    set balance_usd = balance_usd + lot_row.current_bid,
        updated_at = now()
    where tg_id = lot_row.highest_bidder_tg_id;
  end if;

  update public.players
  set balance_usd = balance_usd - required_balance,
      updated_at = now()
  where tg_id = p_tg_id
  returning balance_usd into bidder_balance;

  update public.auction_lots
  set current_bid = p_bid_amount,
      highest_bidder_tg_id = p_tg_id
  where id = p_lot_id
  returning * into lot_row;

  return jsonb_build_object(
    'success', true,
    'current_bid', lot_row.current_bid,
    'highest_bidder_tg_id', lot_row.highest_bidder_tg_id,
    'balance_usd', bidder_balance,
    'held_usd', p_bid_amount
  );
end;
$$;

create or replace function public.buyout_auction_lot(p_tg_id bigint, p_lot_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  lot_row public.auction_lots%rowtype;
  buyer_balance numeric(12, 2);
  required_balance numeric(12, 2);
  card_row public.player_cards%rowtype;
  locked_player_id bigint;
begin
  select * into lot_row
  from public.auction_lots
  where id = p_lot_id
  for update;
  if not found then
    return jsonb_build_object('success', false, 'code', 'LOT_NOT_FOUND');
  end if;
  if lot_row.status <> 'active' or lot_row.ends_at <= now() or lot_row.seller_tg_id = p_tg_id then
    return jsonb_build_object('success', false, 'code', 'LOT_UNAVAILABLE');
  end if;
  if lot_row.buyout_price is null then
    return jsonb_build_object('success', false, 'code', 'NO_BUYOUT');
  end if;

  for locked_player_id in
    select player_id
    from unnest(array[p_tg_id, lot_row.seller_tg_id, lot_row.highest_bidder_tg_id]) as ids(player_id)
    where player_id is not null
    order by player_id
  loop
    perform 1 from public.players where tg_id = locked_player_id for update;
  end loop;

  select * into card_row
  from public.player_cards
  where id = lot_row.card_id
  for update;
  if not found or card_row.tg_id <> lot_row.seller_tg_id then
    return jsonb_build_object('success', false, 'code', 'LOT_CARD_UNAVAILABLE');
  end if;

  required_balance := lot_row.buyout_price
    - case when lot_row.highest_bidder_tg_id = p_tg_id then lot_row.current_bid else 0 end;
  if required_balance < 0 then
    return jsonb_build_object('success', false, 'code', 'LOT_UNAVAILABLE');
  end if;
  select balance_usd into buyer_balance
  from public.players
  where tg_id = p_tg_id;
  if not found then
    return jsonb_build_object('success', false, 'code', 'PLAYER_NOT_FOUND');
  end if;
  if buyer_balance < required_balance then
    return jsonb_build_object('success', false, 'code', 'INSUFFICIENT_BALANCE');
  end if;

  if lot_row.highest_bidder_tg_id is not null and lot_row.highest_bidder_tg_id <> p_tg_id then
    update public.players
    set balance_usd = balance_usd + lot_row.current_bid,
        updated_at = now()
    where tg_id = lot_row.highest_bidder_tg_id;
  end if;

  update public.players
  set balance_usd = balance_usd - required_balance,
      updated_at = now()
  where tg_id = p_tg_id
  returning balance_usd into buyer_balance;

  update public.players
  set balance_usd = balance_usd + lot_row.buyout_price,
      updated_at = now()
  where tg_id = lot_row.seller_tg_id;

  update public.player_cards
  set tg_id = p_tg_id,
      in_squad = false
  where id = lot_row.card_id
  returning * into card_row;

  update public.auction_lots
  set status = 'sold',
      current_bid = lot_row.buyout_price,
      highest_bidder_tg_id = p_tg_id
  where id = p_lot_id;

  return jsonb_build_object(
    'success', true,
    'balance_usd', buyer_balance,
    'paid_usd', lot_row.buyout_price,
    'card', jsonb_build_object(
      'id', card_row.id,
      'name', card_row.name,
      'rank', card_row.rank,
      'rarity', card_row.rarity,
      'power', card_row.power,
      'in_squad', card_row.in_squad,
      'created_at', card_row.created_at
    )
  );
end;
$$;

create or replace function public.remove_auction_lot(p_tg_id bigint, p_lot_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  lot_row public.auction_lots%rowtype;
begin
  select * into lot_row
  from public.auction_lots
  where id = p_lot_id
  for update;
  if not found then
    return jsonb_build_object('success', false, 'code', 'LOT_NOT_FOUND');
  end if;
  if lot_row.seller_tg_id <> p_tg_id then
    return jsonb_build_object('success', false, 'code', 'NOT_LOT_OWNER');
  end if;
  if lot_row.status <> 'active' or lot_row.ends_at <= now() or lot_row.highest_bidder_tg_id is not null then
    return jsonb_build_object('success', false, 'code', 'LOT_NOT_REMOVABLE');
  end if;

  update public.auction_lots set status = 'cancelled' where id = p_lot_id;
  return jsonb_build_object('success', true, 'card_id', lot_row.card_id);
end;
$$;

create or replace function public.settle_expired_auction_lots()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  lot_row public.auction_lots%rowtype;
  locked_player_id bigint;
  settled_count integer := 0;
begin
  for lot_row in
    select *
    from public.auction_lots
    where status = 'active' and ends_at <= now()
    order by ends_at, id
    for update skip locked
  loop
    if lot_row.highest_bidder_tg_id is not null then
      for locked_player_id in
        select player_id
        from unnest(array[lot_row.seller_tg_id, lot_row.highest_bidder_tg_id]) as ids(player_id)
        order by player_id
      loop
        perform 1 from public.players where tg_id = locked_player_id for update;
      end loop;

      update public.players
      set balance_usd = balance_usd + lot_row.current_bid,
          updated_at = now()
      where tg_id = lot_row.seller_tg_id;

      update public.player_cards
      set tg_id = lot_row.highest_bidder_tg_id,
          in_squad = false
      where id = lot_row.card_id and tg_id = lot_row.seller_tg_id;
    end if;

    update public.auction_lots
    set status = 'completed'
    where id = lot_row.id;
    settled_count := settled_count + 1;
  end loop;

  return jsonb_build_object('settled_count', settled_count);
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
  last_hit_at timestamptz;
  retry_after integer;
begin
  perform 1 from public.players where tg_id = p_tg_id for update;
  if not found then
    return jsonb_build_object('success', false, 'code', 'PLAYER_NOT_FOUND');
  end if;

  select count(*) into hit_count
  from public.raid_hits
  where tg_id = p_tg_id
    and created_at >= date_trunc('week', now());
  if hit_count >= 5 then
    return jsonb_build_object('success', false, 'code', 'WEEKLY_LIMIT');
  end if;

  select created_at into last_hit_at
  from public.raid_hits
  where tg_id = p_tg_id
  order by created_at desc
  limit 1;
  if last_hit_at is not null and last_hit_at > now() - interval '10 seconds' then
    retry_after := greatest(1, ceil(extract(epoch from last_hit_at + interval '10 seconds' - now()))::integer);
    return jsonb_build_object('success', false, 'code', 'COOLDOWN', 'retry_after', retry_after);
  end if;

  select * into boss_row
  from public.raid_bosses
  where hp_current > 0 and ends_at > now()
  order by ends_at asc
  limit 1
  for update;
  if not found then
    return jsonb_build_object('success', false, 'code', 'NO_ACTIVE_BOSS');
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
    'success', true,
    'damage', hit_damage,
    'hp_current', boss_row.hp_current,
    'hp_max', boss_row.hp_max
  );
end;
$$;

revoke all on function public.place_auction_bid(bigint, uuid, numeric) from public, anon, authenticated;
revoke all on function public.create_auction_lot(bigint, uuid, numeric, numeric) from public, anon, authenticated;
revoke all on function public.buyout_auction_lot(bigint, uuid) from public, anon, authenticated;
revoke all on function public.remove_auction_lot(bigint, uuid) from public, anon, authenticated;
revoke all on function public.settle_expired_auction_lots() from public, anon, authenticated;
revoke all on function public.record_raid_hit(bigint) from public, anon, authenticated;
grant execute on function public.place_auction_bid(bigint, uuid, numeric) to service_role;
grant execute on function public.create_auction_lot(bigint, uuid, numeric, numeric) to service_role;
grant execute on function public.buyout_auction_lot(bigint, uuid) to service_role;
grant execute on function public.remove_auction_lot(bigint, uuid) to service_role;
grant execute on function public.settle_expired_auction_lots() to service_role;
grant execute on function public.record_raid_hit(bigint) to service_role;
