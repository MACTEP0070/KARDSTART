create table if not exists public.ton_deposits (
  id uuid primary key default gen_random_uuid(),
  tg_id bigint not null references public.players(tg_id) on delete cascade,
  tx_hash text unique,
  payload_ref text not null unique,
  amount_ton numeric(18, 9) not null check (amount_ton > 0),
  credited_usd numeric(12, 2) not null default 0 check (credited_usd >= 0),
  status text not null default 'pending' check (status in ('pending', 'credited', 'expired')),
  created_at timestamptz not null default now()
);

create index if not exists ton_deposits_by_player_and_created
  on public.ton_deposits(tg_id, created_at desc);

alter table public.ton_deposits enable row level security;
revoke all on public.ton_deposits from anon, authenticated;

create or replace function public.credit_ton_deposit(
  p_tg_id bigint,
  p_payload_ref text,
  p_tx_hash text,
  p_amount_ton numeric,
  p_credited_usd numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  deposit_row public.ton_deposits%rowtype;
  updated_balance numeric(12, 2);
begin
  if p_tx_hash is null or length(p_tx_hash) = 0
    or p_amount_ton is null or p_amount_ton <= 0
    or p_credited_usd is null or p_credited_usd <= 0
  then
    raise exception 'Invalid TON deposit';
  end if;

  select * into deposit_row
  from public.ton_deposits
  where tg_id = p_tg_id and payload_ref = p_payload_ref
  for update;

  if not found then
    raise exception 'TON deposit was not found';
  end if;

  if deposit_row.status = 'credited' then
    if deposit_row.tx_hash <> p_tx_hash then
      raise exception 'TON deposit was already credited by another transaction';
    end if;

    select balance_usd into updated_balance
    from public.players
    where tg_id = p_tg_id;

    return jsonb_build_object(
      'success', true,
      'credited', false,
      'balance_usd', updated_balance,
      'credited_usd', deposit_row.credited_usd
    );
  end if;

  if deposit_row.status <> 'pending' or deposit_row.amount_ton <> p_amount_ton then
    raise exception 'TON deposit does not match the verified payment';
  end if;

  update public.ton_deposits
  set tx_hash = p_tx_hash,
      credited_usd = p_credited_usd,
      status = 'credited'
  where id = deposit_row.id;

  update public.players
  set balance_usd = balance_usd + p_credited_usd,
      updated_at = now()
  where tg_id = p_tg_id
  returning balance_usd into updated_balance;

  if not found then
    raise exception 'Player account was not found';
  end if;

  return jsonb_build_object(
    'success', true,
    'credited', true,
    'balance_usd', updated_balance,
    'credited_usd', p_credited_usd
  );
end;
$$;

revoke all on function public.credit_ton_deposit(bigint, text, text, numeric, numeric) from public, anon, authenticated;
grant execute on function public.credit_ton_deposit(bigint, text, text, numeric, numeric) to service_role;
