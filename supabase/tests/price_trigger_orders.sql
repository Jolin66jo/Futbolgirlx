begin;

insert into auth.users (id, email, email_confirmed_at)
values ('00000000-0000-0000-0000-000000000090', 'price-orders@test.local', now())
on conflict (id) do nothing;
insert into auth.users (id, email, email_confirmed_at)
values ('00000000-0000-0000-0000-000000000091', 'price-orders-other@test.local', now())
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000090', true);

do $$
declare
  v_buy_order bigint;
begin
  v_buy_order := public.create_price_order('KC', 'limit_buy', 1, 60);
  if not exists (
    select 1 from public.price_orders
    where id = v_buy_order and status = 'open' and order_type = 'limit_buy'
  ) then raise exception 'limit buy was not created'; end if;
  begin
    perform public.create_price_order('KC', null, 1, 30);
    raise exception 'order without a type unexpectedly succeeded';
  exception when others then
    if sqlerrm <> 'unsupported price order type' then raise; end if;
  end;
  begin
    perform public.execute_trade('KC', null, 1);
    raise exception 'trade without a side unexpectedly succeeded';
  exception when others then
    if sqlerrm <> 'side must be buy or sell' then raise; end if;
  end;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000091', true);
do $$
begin
  if exists (select 1 from public.price_orders) then
    raise exception 'another account can read private price orders';
  end if;
  begin
    perform public.cancel_price_order((
      select min(id) from public.price_orders
    ));
  exception when others then
    if sqlerrm not like 'price order is not open or is not owned by this account' then raise; end if;
  end;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000090', true);

reset role;
insert into public.price_ticks (club_id, price, source) values ('KC', 61, 'tick');

do $$
begin
  if not exists (
    select 1 from public.price_orders
    where user_id = '00000000-0000-0000-0000-000000000090'
      and order_type = 'limit_buy' and status = 'open'
  ) then raise exception 'limit buy triggered above its target'; end if;
end $$;
insert into public.price_ticks (club_id, price, source) values ('KC', 50, 'tick');

do $$
declare v_order public.price_orders%rowtype;
begin
  select * into v_order from public.price_orders
  where user_id = '00000000-0000-0000-0000-000000000090'
    and order_type = 'limit_buy'
  order by id desc limit 1;
  if v_order.status <> 'filled' or v_order.executed_trade_id is null then
    raise exception 'limit buy did not fill on the eligible tick';
  end if;
  if v_order.filled_price > v_order.trigger_price then
    raise exception 'limit buy filled above its trigger price';
  end if;
  if not exists (
    select 1 from public.holdings
    where user_id = v_order.user_id and club_id = 'KC' and qty = 1
  ) then raise exception 'limit buy did not create its holding'; end if;
end $$;

set local role authenticated;
do $$
begin
  perform public.create_price_order('KC', 'limit_buy', 1, 50);
end $$;
reset role;
insert into public.price_ticks (club_id, price, source) values ('KC', 50, 'tick');

do $$
begin
  if not exists (
    select 1 from public.price_orders
    where user_id = '00000000-0000-0000-0000-000000000090'
      and order_type = 'limit_buy' and trigger_price = 50 and status = 'open'
  ) then raise exception 'limit buy filled when ask was above its target'; end if;
end $$;
insert into public.price_ticks (club_id, price, source) values ('KC', 49.9, 'tick');

do $$
begin
  if not exists (
    select 1 from public.price_orders
    where user_id = '00000000-0000-0000-0000-000000000090'
      and order_type = 'limit_buy' and trigger_price = 50
      and status = 'filled' and filled_price <= trigger_price
  ) then raise exception 'limit buy did not respect its ask target'; end if;
end $$;

set local role authenticated;
do $$
declare
  v_order bigint;
  v_untriggered bigint;
begin
  v_untriggered := public.create_price_order('KC', 'stop_loss', 1, 20);
  begin
    perform public.execute_trade('KC', 'sell', 2);
    raise exception 'direct sell unexpectedly used shares reserved by an order';
  exception when others then
    if sqlerrm not like 'shares are reserved for open price orders' then raise; end if;
  end;
  perform public.cancel_price_order(v_untriggered);
  v_order := public.create_price_order('KC', 'stop_loss', 1, 60);
  if v_order is null then raise exception 'stop-loss order did not return an id'; end if;
end $$;
reset role;
insert into public.price_ticks (club_id, price, source) values ('KC', 55, 'tick');

do $$
begin
  if not exists (
    select 1 from public.price_orders
    where user_id = '00000000-0000-0000-0000-000000000090'
      and order_type = 'stop_loss' and status = 'filled'
  ) then raise exception 'stop-loss did not fill at or below its trigger'; end if;
end $$;

set local role authenticated;
do $$
begin
  perform public.create_price_order('KC', 'limit_buy', 1, 60);
end $$;
reset role;
insert into public.price_ticks (club_id, price, source) values ('KC', 50, 'tick');

set local role authenticated;
do $$
begin
  perform public.create_price_order('KC', 'limit_sell', 2, 45);
end $$;
reset role;
insert into public.price_ticks (club_id, price, source) values ('KC', 45, 'tick');

do $$
begin
  if not exists (
    select 1 from public.price_orders
    where user_id = '00000000-0000-0000-0000-000000000090'
      and order_type = 'limit_sell' and trigger_price = 45 and status = 'open'
  ) then raise exception 'limit sell filled when bid was below its target'; end if;
end $$;
insert into public.price_ticks (club_id, price, source) values ('KC', 46, 'tick');

do $$
begin
  if not exists (
    select 1 from public.price_orders
    where user_id = '00000000-0000-0000-0000-000000000090'
      and order_type = 'limit_sell' and status = 'filled'
      and filled_price >= trigger_price
  ) then raise exception 'limit sell did not fill at or above its trigger'; end if;
end $$;

set local role authenticated;
do $$
declare
  v_order bigint;
begin
  v_order := public.create_price_order('KC', 'limit_buy', 150, 60);
  begin
    perform public.execute_trade('KC', 'buy', 100);
    raise exception 'market buy unexpectedly spent FXD reserved for a price order';
  exception when others then
    if sqlerrm not like 'insufficient available cash' then raise; end if;
  end;
  perform public.cancel_price_order(v_order);
end $$;

do $$
begin
  begin
    perform public.create_price_order('KC', 'limit_sell', 1, 40);
    raise exception 'sell order without shares unexpectedly succeeded';
  exception when others then
    if sqlerrm not like 'you do not own that many shares' then raise; end if;
  end;
end $$;
reset role;

do $$
begin
  if has_table_privilege('anon', 'public.price_orders', 'SELECT')
     or has_table_privilege('authenticated', 'public.price_orders', 'INSERT')
     or has_table_privilege('authenticated', 'public.price_orders', 'UPDATE')
     or has_table_privilege('authenticated', 'public.price_orders', 'DELETE') then
    raise exception 'price order table exposes an unintended direct grant';
  end if;
  if not has_table_privilege('authenticated', 'public.price_orders', 'SELECT') then
    raise exception 'authenticated users cannot read their RLS-filtered orders';
  end if;
  if not exists (
    select 1 from public.price_orders
    where user_id = '00000000-0000-0000-0000-000000000090'
      and status = 'cancelled'
  ) then raise exception 'order cancellation did not update its status'; end if;
end $$;

rollback;
