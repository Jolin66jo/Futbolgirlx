-- Supply-driven pricing checks. Everything rolls back.
begin;

insert into auth.users (id, email, email_confirmed_at) values
  ('20000000-0000-0000-0000-000000000001', 'supply-a@test.local', now()),
  ('20000000-0000-0000-0000-000000000002', 'supply-b@test.local', now()),
  ('20000000-0000-0000-0000-000000000003', 'supply-delete@test.local', now())
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-0000-0000-000000000001', true);

do $$
declare
  v_start_shares bigint;
  v_start_anchor numeric;
  v_expected numeric;
  v_price numeric;
  v_impact numeric;
  v_trade_id bigint;
  v_ledger_id bigint;
  v_rejected boolean;
begin
  select shares_held, anchor_price into v_start_shares, v_start_anchor
  from public.clubs where id = 'KC';

  perform public.execute_trade('KC', 'buy', 100);
  if (select shares_held from public.clubs where id = 'KC') <> v_start_shares + 100 then
    raise exception 'FAIL: buy did not increase shares_held by 100';
  end if;
  select round(greatest(c.initial_price * public.cfg('price_floor_mult'),
      least(c.initial_price * public.cfg('price_cap_mult'),
        c.base_anchor_price * (1 + c.shares_held / public.club_depth(c.id)))), 6)
  into v_expected from public.clubs c where id = 'KC';
  if (select anchor_price from public.clubs where id = 'KC') <> v_expected then
    raise exception 'FAIL: buy anchor does not match formula';
  end if;

  perform public.execute_trade('KC', 'sell', 100);
  if (select shares_held from public.clubs where id = 'KC') <> v_start_shares
     or (select anchor_price from public.clubs where id = 'KC') <> v_start_anchor then
    raise exception 'FAIL: round-trip sell did not restore shares and anchor exactly';
  end if;

  perform public.execute_trade('KC', 'buy', 100);
  perform public.execute_trade('KC', 'buy', 50);
  perform public.execute_trade('KC', 'sell', 75);
  perform public.execute_trade('KC', 'buy', 25);
  perform public.execute_trade('KC', 'sell', 50);
  select round(greatest(c.initial_price * public.cfg('price_floor_mult'),
      least(c.initial_price * public.cfg('price_cap_mult'),
        c.base_anchor_price * (1 + c.shares_held / public.club_depth(c.id)))), 6)
  into v_expected from public.clubs c where id = 'KC';
  if (select anchor_price from public.clubs where id = 'KC') <> v_expected then
    raise exception 'FAIL: mixed-order anchor does not match formula';
  end if;
  perform public.execute_trade('KC', 'sell', 50);

  select price into v_price from public.latest_prices where club_id = 'KC';
  v_impact := least(public.cfg('impact_cap'), 100 / public.club_depth('KC'));
  perform public.execute_trade('KC', 'buy', 100);
  if (select price from public.latest_prices where club_id = 'KC') <> round(v_price * (1 + v_impact), 6) then
    raise exception 'FAIL: instant impact does not match min(cap, qty / club_depth)';
  end if;
  perform public.execute_trade('KC', 'sell', 100);

  select id into v_trade_id from public.trades
  where user_id = '20000000-0000-0000-0000-000000000001'
  order by id limit 1;
  select id into v_ledger_id from public.ledger
  where user_id = '20000000-0000-0000-0000-000000000001'
  order by id limit 1;

  v_rejected := false;
  begin
    update public.trades set qty = qty where id = v_trade_id;
  exception when insufficient_privilege then v_rejected := true;
    when raise_exception then
      if sqlerrm = 'trades is append-only' then v_rejected := true; else raise; end if;
  end;
  if not v_rejected then raise exception 'FAIL: authenticated user updated trades'; end if;

  v_rejected := false;
  begin
    delete from public.trades where id = v_trade_id;
  exception when insufficient_privilege then v_rejected := true;
    when raise_exception then
      if sqlerrm = 'trades is append-only' then v_rejected := true; else raise; end if;
  end;
  if not v_rejected then raise exception 'FAIL: authenticated user deleted trades'; end if;

  v_rejected := false;
  begin
    update public.ledger set amount = amount where id = v_ledger_id;
  exception when insufficient_privilege then v_rejected := true;
    when raise_exception then
      if sqlerrm = 'ledger is append-only' then v_rejected := true; else raise; end if;
  end;
  if not v_rejected then raise exception 'FAIL: authenticated user updated ledger'; end if;

  v_rejected := false;
  begin
    delete from public.ledger where id = v_ledger_id;
  exception when insufficient_privilege then v_rejected := true;
    when raise_exception then
      if sqlerrm = 'ledger is append-only' then v_rejected := true; else raise; end if;
  end;
  if not v_rejected then raise exception 'FAIL: authenticated user deleted ledger'; end if;
end $$;

reset role;
do $$
declare
  v_trade_id bigint;
  v_ledger_id bigint;
  v_rejected boolean;
begin
  select id into v_trade_id from public.trades
  where user_id = '20000000-0000-0000-0000-000000000001'
  order by id limit 1;
  select id into v_ledger_id from public.ledger
  where user_id = '20000000-0000-0000-0000-000000000001'
  order by id limit 1;

  v_rejected := false;
  begin
    update public.trades set qty = qty where id = v_trade_id;
  exception when raise_exception then
    if sqlerrm = 'trades is append-only' then v_rejected := true; else raise; end if;
  end;
  if not v_rejected then raise exception 'FAIL: postgres updated trades outside a cascade'; end if;

  v_rejected := false;
  begin
    delete from public.trades where id = v_trade_id;
  exception when raise_exception then
    if sqlerrm = 'trades is append-only' then v_rejected := true; else raise; end if;
  end;
  if not v_rejected then raise exception 'FAIL: postgres deleted trades outside a cascade'; end if;

  v_rejected := false;
  begin
    update public.ledger set amount = amount where id = v_ledger_id;
  exception when raise_exception then
    if sqlerrm = 'ledger is append-only' then v_rejected := true; else raise; end if;
  end;
  if not v_rejected then raise exception 'FAIL: postgres updated ledger outside a cascade'; end if;

  v_rejected := false;
  begin
    delete from public.ledger where id = v_ledger_id;
  exception when raise_exception then
    if sqlerrm = 'ledger is append-only' then v_rejected := true; else raise; end if;
  end;
  if not v_rejected then raise exception 'FAIL: postgres deleted ledger outside a cascade'; end if;
end $$;

update public.market_config set value = 0 where key = 'impact_cap';

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-0000-0000-000000000001', true);
do $$
declare
  v_cash_before numeric;
  v_cash_after numeric;
  v_mid numeric;
  v_buy jsonb;
  v_sell jsonb;
begin
  select cash into v_cash_before from public.wallets
  where user_id = '20000000-0000-0000-0000-000000000001';
  select price into v_mid from public.latest_prices where club_id = 'KC';
  v_buy := public.execute_trade('KC', 'buy', 100);
  v_sell := public.execute_trade('KC', 'sell', 100);
  select cash into v_cash_after from public.wallets
  where user_id = '20000000-0000-0000-0000-000000000001';
  if round(v_cash_before - v_cash_after, 4)
       <> round((v_buy->>'total')::numeric - (v_sell->>'total')::numeric, 4)
     or (v_buy->>'price')::numeric <> round(v_mid * (1 + public.cfg('spread') / 2), 6)
     or (v_sell->>'price')::numeric <> round(v_mid * (1 - public.cfg('spread') / 2), 6) then
    raise exception 'FAIL: round trip did not cost only the spread';
  end if;
end $$;

reset role;
update public.market_config set value = 0.05 where key = 'impact_cap';
update public.market_config set value = 1 where key = 'supply_depth_value';
update public.clubs set position_adj = -1 where id = (
  select id from public.clubs where id <> 'KC' limit 1
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-0000-0000-000000000001', true);
select public.execute_trade('KC', 'buy', 100);

reset role;
do $$
declare
  v_floor_club text;
  v_held bigint;
begin
  if (select anchor_price from public.clubs where id = 'KC')
       <> (select round(initial_price * 2, 6) from public.clubs where id = 'KC') then
    raise exception 'FAIL: anchor did not clamp at 2x initial price';
  end if;

  select id into v_floor_club from public.clubs where position_adj = -1 limit 1;
  perform public.recompute_anchors();
  if (select anchor_price from public.clubs where id = v_floor_club)
       <> (select round(initial_price * 0.5, 6) from public.clubs where id = v_floor_club) then
    raise exception 'FAIL: anchor did not clamp at 0.5x initial price';
  end if;

  update public.market_config set value = 100000 where key = 'supply_depth_value';
  perform public.recompute_anchors();

  if exists (
    select 1 from public.clubs c
    where c.shares_held <> coalesce((select sum(h.qty) from public.holdings h where h.club_id = c.id), 0)
  ) then
    raise exception 'FAIL: shares_held does not equal holdings sum';
  end if;

  insert into public.holdings (user_id, club_id, qty, avg_cost)
  values ('20000000-0000-0000-0000-000000000003', 'KC', 7, 1);
  select shares_held into v_held from public.clubs where id = 'KC';
  delete from auth.users where id = '20000000-0000-0000-0000-000000000003';
  if (select shares_held from public.clubs where id = 'KC') <> v_held - 7 then
    raise exception 'FAIL: deleting a user did not update club shares_held';
  end if;

  if (select anchor_price from public.clubs where id = 'KC')
       <> public.demand_anchor('KC') then
    raise exception 'FAIL: deleting a user did not recompute the anchor';
  end if;
end $$;

set local role service_role;
do $$
declare i integer;
begin
  for i in 1..500 loop
    perform public.tick_prices();
  end loop;
  if exists (
    select 1 from public.clubs c join public.latest_prices lp on lp.club_id = c.id
    where lp.price < c.anchor_price * 0.95
       or lp.price > c.anchor_price * 1.05
       or lp.price < c.initial_price * 0.5
       or lp.price > c.initial_price * 2
  ) then
    raise exception 'FAIL: tick prices outside anchor tolerance or price bounds';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-0000-0000-000000000002', true);
do $$ begin
  perform public.recompute_anchors();
  raise exception 'FAIL: authenticated user executed recompute_anchors';
exception when insufficient_privilege then
  null;
end $$;

rollback;
