create table public.price_orders (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  club_id text not null references public.clubs(id) on update cascade,
  order_type text not null check (order_type in ('limit_buy', 'limit_sell', 'stop_loss')),
  quantity bigint not null check (quantity > 0),
  trigger_price numeric(18,6) not null check (trigger_price > 0),
  status text not null default 'open'
    check (status in ('open', 'processing', 'filled', 'cancelled', 'failed')),
  filled_price numeric(18,6),
  executed_trade_id bigint references public.trades(id),
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  filled_at timestamptz
);
create index price_orders_open_by_club
  on public.price_orders (club_id, created_at, id) where status = 'open';
create index price_orders_user_history
  on public.price_orders (user_id, created_at desc, id desc);

alter table public.price_orders enable row level security;
create policy "own price orders read" on public.price_orders
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.price_orders from anon, authenticated;
grant select on public.price_orders to authenticated;

create function public.create_price_order(
  p_club text,
  p_order_type text,
  p_quantity bigint,
  p_trigger_price numeric
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_club public.clubs%rowtype;
  v_wallet numeric;
  v_holding bigint;
  v_reserved_cash numeric;
  v_reserved_shares bigint;
  v_required_cash numeric;
  v_trigger_price numeric;
  v_current_price numeric;
  v_order_id bigint;
begin
  if v_user is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if not exists (
    select 1 from auth.users u
    where u.id = v_user and u.email_confirmed_at is not null
  ) then raise exception 'email not verified' using errcode = '42501'; end if;
  if p_order_type is null or p_order_type not in ('limit_buy', 'limit_sell', 'stop_loss') then
    raise exception 'unsupported price order type';
  end if;
  if p_quantity is null or p_quantity < 1 then
    raise exception 'quantity must be a whole number of at least 1';
  end if;
  if p_quantity > public.cfg('max_order_qty') then
    raise exception 'order exceeds the maximum size';
  end if;
  if p_trigger_price is null or p_trigger_price <= 0 then
    raise exception 'trigger price must be greater than zero';
  end if;

  select * into v_club from public.clubs where id = p_club for update;
  if not found then raise exception 'unknown club'; end if;
  select price into v_current_price from public.price_ticks
  where club_id = p_club order by created_at desc, id desc limit 1;
  if v_current_price is null then raise exception 'no price available'; end if;
  v_trigger_price := round(p_trigger_price, 6);
  if v_trigger_price < v_club.initial_price * public.cfg('price_floor_mult')
     or v_trigger_price > v_club.initial_price * public.cfg('price_cap_mult') then
    raise exception 'trigger price is outside the club price limits';
  end if;

  if p_order_type = 'limit_buy' then
    select cash into v_wallet from public.wallets where user_id = v_user for update;
    if not found then raise exception 'wallet missing'; end if;
    select coalesce(sum(round(
      quantity * trigger_price * (1 + public.cfg('spread') / 2), 4
    )), 0) into v_reserved_cash
    from public.price_orders
    where user_id = v_user and status = 'open' and order_type = 'limit_buy';
    v_required_cash := round(
      p_quantity * v_trigger_price * (1 + public.cfg('spread') / 2), 4
    );
    if v_wallet - v_reserved_cash < v_required_cash then
      raise exception 'insufficient available cash for this price order';
    end if;
  else
    select qty into v_holding from public.holdings
    where user_id = v_user and club_id = p_club for update;
    if not found then raise exception 'you do not own that many shares'; end if;
    select coalesce(sum(quantity), 0) into v_reserved_shares
    from public.price_orders
    where user_id = v_user and club_id = p_club and status = 'open'
      and order_type in ('limit_sell', 'stop_loss');
    if v_holding - v_reserved_shares < p_quantity then
      raise exception 'not enough unreserved shares for this price order';
    end if;
  end if;

  insert into public.price_orders (user_id, club_id, order_type, quantity, trigger_price)
  values (v_user, p_club, p_order_type, p_quantity, v_trigger_price)
  returning id into v_order_id;
  return v_order_id;
end $$;
revoke all on function public.create_price_order(text, text, bigint, numeric) from public, anon;
grant execute on function public.create_price_order(text, text, bigint, numeric) to authenticated;

create function public.cancel_price_order(p_order_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  update public.price_orders
  set status = 'cancelled', updated_at = now()
  where id = p_order_id and user_id = v_user and status = 'open';
  if not found then raise exception 'price order is not open or is not owned by this account'; end if;
end $$;
revoke all on function public.cancel_price_order(bigint) from public, anon;
grant execute on function public.cancel_price_order(bigint) to authenticated;

create function public.execute_price_order_trade(
  p_user uuid,
  p_club text,
  p_side text,
  p_quantity bigint,
  p_order_id bigint
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_spread numeric := public.cfg('spread');
  v_club public.clubs%rowtype;
  v_h public.holdings%rowtype;
  v_price numeric;
  v_exec numeric;
  v_total numeric;
  v_cash numeric;
  v_reserved_cash numeric;
  v_reserved_shares bigint;
  v_impact numeric;
  v_new numeric;
  v_trade bigint;
  v_amount numeric;
  v_order public.price_orders%rowtype;
begin
  if p_user is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if not exists (
    select 1 from auth.users u
    where u.id = p_user and u.email_confirmed_at is not null
  ) then raise exception 'email not verified' using errcode = '42501'; end if;
  if p_side is null or p_side not in ('buy', 'sell') then raise exception 'side must be buy or sell'; end if;
  if p_quantity is null or p_quantity < 1 then
    raise exception 'quantity must be a whole number of at least 1';
  end if;
  if p_quantity > public.cfg('max_order_qty') then
    raise exception 'order exceeds the maximum size';
  end if;
  if p_order_id is not null then
    select * into v_order from public.price_orders
    where id = p_order_id and user_id = p_user and status = 'processing';
    if not found or v_order.club_id <> p_club or v_order.quantity <> p_quantity then
      raise exception 'price order is not available for execution';
    end if;
  end if;

  select * into v_club from public.clubs where id = p_club for update;
  if not found then raise exception 'unknown club'; end if;
  if p_side = 'buy' and v_club.shares_held + p_quantity > v_club.float_shares then
    raise exception 'not enough shares available';
  end if;
  select price into v_price from public.price_ticks
  where club_id = p_club order by created_at desc, id desc limit 1;
  if v_price is null then raise exception 'no price available'; end if;
  select cash into v_cash from public.wallets where user_id = p_user for update;
  if not found then raise exception 'wallet missing'; end if;

  if p_side = 'buy' then
    v_exec := round(v_price * (1 + v_spread / 2), 6);
    v_total := round(v_exec * p_quantity, 4);
    select coalesce(sum(round(
      quantity * trigger_price * (1 + v_spread / 2), 4
    )), 0) into v_reserved_cash
    from public.price_orders
    where user_id = p_user and status = 'open' and order_type = 'limit_buy';
    if v_total > v_cash - v_reserved_cash then raise exception 'insufficient available cash'; end if;
    if p_order_id is not null and v_total > round(
      v_order.quantity * v_order.trigger_price * (1 + v_spread / 2), 4
    ) then raise exception 'price order exceeded its reserved cash'; end if;

    insert into public.holdings (user_id, club_id, qty, avg_cost)
    values (p_user, p_club, p_quantity, v_exec)
    on conflict (user_id, club_id) do update set
      qty = public.holdings.qty + excluded.qty,
      avg_cost = round(
        (public.holdings.avg_cost * public.holdings.qty + excluded.avg_cost * excluded.qty)
        / (public.holdings.qty + excluded.qty), 6
      ),
      updated_at = now();
    v_amount := -v_total;
  else
    select * into v_h from public.holdings
    where user_id = p_user and club_id = p_club for update;
    if not found or v_h.qty < p_quantity then
      raise exception 'you do not own that many shares';
    end if;
    select coalesce(sum(quantity), 0) into v_reserved_shares
    from public.price_orders
    where user_id = p_user and club_id = p_club and status = 'open'
      and order_type in ('limit_sell', 'stop_loss');
    if v_h.qty - v_reserved_shares < p_quantity then
      raise exception 'shares are reserved for open price orders';
    end if;
    v_exec := round(v_price * (1 - v_spread / 2), 6);
    v_total := round(v_exec * p_quantity, 4);
    if v_h.qty = p_quantity then
      delete from public.holdings where user_id = p_user and club_id = p_club;
    else
      update public.holdings set qty = qty - p_quantity, updated_at = now()
      where user_id = p_user and club_id = p_club;
    end if;
    v_amount := v_total;
  end if;

  v_cash := v_cash + v_amount;
  update public.wallets set cash = v_cash, updated_at = now() where user_id = p_user;
  insert into public.trades (user_id, club_id, side, qty, price, total)
  values (p_user, p_club, p_side, p_quantity, v_exec, v_total)
  returning id into v_trade;
  insert into public.ledger (user_id, kind, amount, balance_after, trade_id)
  values (p_user, p_side, v_amount, v_cash, v_trade);

  v_impact := least(public.cfg('impact_cap'), p_quantity / public.club_depth(p_club))
    * case when p_side = 'buy' then 1 else -1 end;
  v_new := round(greatest(
    v_club.initial_price * public.cfg('price_floor_mult'),
    least(v_club.initial_price * public.cfg('price_cap_mult'), v_price * (1 + v_impact))
  ), 6);
  insert into public.price_ticks (club_id, price, source) values (p_club, v_new, 'trade');

  return jsonb_build_object(
    'trade_id', v_trade, 'club', p_club, 'side', p_side, 'qty', p_quantity,
    'price', v_exec, 'total', v_total, 'cash', v_cash, 'new_market_price', v_new
  );
end $$;
revoke all on function public.execute_price_order_trade(uuid, text, text, bigint, bigint)
  from public, anon, authenticated, service_role;

create or replace function public.execute_trade(p_club text, p_side text, p_qty bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  return public.execute_price_order_trade(auth.uid(), p_club, p_side, p_qty, null);
end $$;
revoke all on function public.execute_trade(text, text, bigint) from public, anon;
grant execute on function public.execute_trade(text, text, bigint) to authenticated;

create function public.process_price_orders_for_club(p_club text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.price_orders%rowtype;
  v_price numeric;
  v_result jsonb;
  v_triggered boolean;
  v_failure text;
begin
  for v_order in
    select * from public.price_orders
    where club_id = p_club and status = 'open'
    order by created_at, id
    for update skip locked
  loop
    select price into v_price from public.price_ticks
    where club_id = p_club order by created_at desc, id desc limit 1;

    v_triggered := case v_order.order_type
      when 'limit_buy' then round(v_price * (1 + public.cfg('spread') / 2), 6) <= v_order.trigger_price
      when 'limit_sell' then round(v_price * (1 - public.cfg('spread') / 2), 6) >= v_order.trigger_price
      when 'stop_loss' then v_price <= v_order.trigger_price
      else false
    end;
    if not v_triggered then continue; end if;

    update public.price_orders set status = 'processing', updated_at = now()
    where id = v_order.id;
    begin
      v_result := public.execute_price_order_trade(
        v_order.user_id,
        v_order.club_id,
        case when v_order.order_type = 'limit_buy' then 'buy' else 'sell' end,
        v_order.quantity,
        v_order.id
      );
    exception when others then
      get stacked diagnostics v_failure = message_text;
      update public.price_orders set
        status = 'failed',
        failure_reason = v_failure,
        updated_at = now()
      where id = v_order.id;
      continue;
    end;
    update public.price_orders set
      status = 'filled',
      filled_price = (v_result ->> 'price')::numeric,
      executed_trade_id = (v_result ->> 'trade_id')::bigint,
      filled_at = now(),
      failure_reason = null,
      updated_at = now()
    where id = v_order.id;
  end loop;
end $$;
revoke all on function public.process_price_orders_for_club(text)
  from public, anon, authenticated, service_role;

create function public.process_price_orders_after_tick() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.process_price_orders_for_club(new.club_id);
  return new;
end $$;
revoke all on function public.process_price_orders_after_tick()
  from public, anon, authenticated, service_role;

create trigger price_orders_after_tick
after insert on public.price_ticks
for each row when (new.source = 'tick')
execute function public.process_price_orders_after_tick();
