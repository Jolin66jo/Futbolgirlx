begin;

do $$
begin
  if exists (select 1 from public.clubs where float_shares <> 10000000) then
    raise exception 'FAIL: a club does not have 10,000,000 shares';
  end if;
  if exists (
    select 1 from public.clubs
    where initial_price <> round(valuation_usd::numeric / 10000000, 6)
  ) then
    raise exception 'FAIL: initial price does not equal valuation / 10,000,000';
  end if;
end
$$;

select 'share count violations (expect 0)' as check,
       count(*) filter (where float_shares <> 10000000) as violations
from public.clubs;
select 'initial price violations (expect 0)' as check,
       count(*) filter (
         where initial_price <> round(valuation_usd::numeric / 10000000, 6)
       ) as violations
from public.clubs;

insert into auth.users (id, email, email_confirmed_at) values
  ('50000000-0000-0000-0000-000000000001', 'share-count-trade@test.local', now()),
  ('50000000-0000-0000-0000-000000000002', 'share-count-cap@test.local', now());

select set_config('request.jwt.claim.sub', '50000000-0000-0000-0000-000000000001', true);
set local role authenticated;

do $$
declare
  v_kc_initial numeric;
  v_kc_base_anchor numeric;
  v_kc_anchor_before numeric;
  v_kc_held_before bigint;
  v_kc_qty bigint;
  v_kc_market_price numeric;
  v_swedish_initial numeric;
  v_swedish_base_anchor numeric;
  v_swedish_anchor_before numeric;
  v_swedish_held_before bigint;
  v_swedish_qty bigint;
  v_swedish_market_price numeric;
  v_kc_spend numeric;
  v_swedish_spend numeric;
  v_expected_spend numeric;
  v_difference numeric;
begin
  select c.initial_price, c.base_anchor_price, c.anchor_price, c.shares_held, lp.price
  into v_kc_initial, v_kc_base_anchor, v_kc_anchor_before, v_kc_held_before, v_kc_market_price
  from public.clubs c join public.latest_prices lp on lp.club_id = c.id
  where c.id = 'KC';
  select c.initial_price, c.base_anchor_price, c.anchor_price, c.shares_held, lp.price
  into v_swedish_initial, v_swedish_base_anchor, v_swedish_anchor_before, v_swedish_held_before, v_swedish_market_price
  from public.clubs c join public.latest_prices lp on lp.club_id = c.id
  where c.id = 'SOL';

  v_kc_qty := round(3120 / v_kc_initial)::bigint;
  v_swedish_qty := round(3120 / v_swedish_initial)::bigint;
  perform public.execute_trade('KC', 'buy', v_kc_qty);
  perform public.execute_trade('SOL', 'buy', v_swedish_qty);

  select total into v_kc_spend from public.trades
  where user_id = '50000000-0000-0000-0000-000000000001' and club_id = 'KC' and side = 'buy';
  select total into v_swedish_spend from public.trades
  where user_id = '50000000-0000-0000-0000-000000000001' and club_id = 'SOL' and side = 'buy';
  v_expected_spend := round(round(v_kc_market_price * (1 + public.cfg('spread') / 2), 6) * v_kc_qty, 4);
  if v_kc_spend <> v_expected_spend then
    raise exception 'FAIL: KC trade total does not match the live seeded quote (% vs %)', v_kc_spend, v_expected_spend;
  end if;
  v_expected_spend := round(round(v_swedish_market_price * (1 + public.cfg('spread') / 2), 6) * v_swedish_qty, 4);
  if v_swedish_spend <> v_expected_spend then
    raise exception 'FAIL: Swedish trade total does not match the live seeded quote (% vs %)', v_swedish_spend, v_expected_spend;
  end if;

  if round((select anchor_price / v_kc_base_anchor from public.clubs where id = 'KC')
           - v_kc_anchor_before / v_kc_base_anchor, 4)
     <> round((select anchor_price / v_swedish_base_anchor from public.clubs where id = 'SOL')
              - v_swedish_anchor_before / v_swedish_base_anchor, 4) then
    raise exception 'FAIL: equal FXD holdings moved the long-run level by different percentages';
  end if;

  perform public.execute_trade('KC', 'sell', v_kc_qty);
  perform public.execute_trade('SOL', 'sell', v_swedish_qty);
  if (select anchor_price from public.clubs where id = 'KC') <> v_kc_anchor_before
     or (select anchor_price from public.clubs where id = 'SOL') <> v_swedish_anchor_before then
    raise exception 'FAIL: buy then sell did not restore the long-run level exactly';
  end if;
  if (select shares_held from public.clubs where id = 'KC') <> v_kc_held_before
     or (select shares_held from public.clubs where id = 'SOL') <> v_swedish_held_before then
    raise exception 'FAIL: buy then sell changed pre-existing shares held';
  end if;

  select difference into v_difference
  from public.wallet_reconciliation
  where user_id = '50000000-0000-0000-0000-000000000001';
  if v_difference <> 0 then
    raise exception 'FAIL: wallet reconciliation difference is %', v_difference;
  end if;
end
$$;

reset role;
update public.wallets set cash = 5000000000
where user_id = '50000000-0000-0000-0000-000000000002';
insert into public.ledger (user_id, kind, amount, balance_after)
values (
  '50000000-0000-0000-0000-000000000002',
  'grant',
  4999990000,
  5000000000
);

select set_config('request.jwt.claim.sub', '50000000-0000-0000-0000-000000000002', true);
set local role authenticated;

do $$
declare
  v_club text;
  v_float bigint;
  v_held bigint;
  v_cash numeric;
  v_price numeric;
  v_trade_count bigint;
  v_holding_qty bigint;
  v_ledger_count bigint;
  v_order_qty bigint;
  v_rejected boolean;
begin
  foreach v_club in array array['KC', 'SOL', 'CHEL', 'BARC'] loop
    select float_shares, shares_held into v_float, v_held
    from public.clubs where id = v_club;
    if v_float <> 10000000 then
      raise exception 'FAIL: unexpected float for %: %', v_club, v_float;
    end if;
    while v_held < v_float loop
      v_order_qty := least(100000, v_float - v_held);
      perform public.execute_trade(v_club, 'buy', v_order_qty);
      v_held := v_held + v_order_qty;
    end loop;

    select shares_held into v_held from public.clubs where id = v_club;
    if v_held <> v_float then
      raise exception 'FAIL: did not buy the entire float for %', v_club;
    end if;
    select cash into v_cash from public.wallets
    where user_id = '50000000-0000-0000-0000-000000000002';
    select price into v_price from public.latest_prices where club_id = v_club;
    select count(*) into v_trade_count from public.trades
    where user_id = '50000000-0000-0000-0000-000000000002' and club_id = v_club;
    select qty into v_holding_qty from public.holdings
    where user_id = '50000000-0000-0000-0000-000000000002' and club_id = v_club;
    select count(*) into v_ledger_count from public.ledger
    where user_id = '50000000-0000-0000-0000-000000000002';

    v_rejected := false;
    begin
      perform public.execute_trade(v_club, 'buy', 1);
    exception when raise_exception then
      if sqlerrm = 'not enough shares available' then
        v_rejected := true;
      else
        raise;
      end if;
    end;
    if not v_rejected then
      raise exception 'FAIL: buy past the float was allowed for %', v_club;
    end if;

    if (select shares_held from public.clubs where id = v_club) <> v_float
       or (select cash from public.wallets
           where user_id = '50000000-0000-0000-0000-000000000002') <> v_cash
       or (select price from public.latest_prices where club_id = v_club) <> v_price
       or (select count(*) from public.trades
           where user_id = '50000000-0000-0000-0000-000000000002' and club_id = v_club) <> v_trade_count
       or (select qty from public.holdings
           where user_id = '50000000-0000-0000-0000-000000000002' and club_id = v_club) <> v_holding_qty
       or (select count(*) from public.ledger
           where user_id = '50000000-0000-0000-0000-000000000002') <> v_ledger_count then
      raise exception 'FAIL: rejected buy changed market, wallet, or trade state for %', v_club;
    end if;
  end loop;
end
$$;

select 'reconciliation difference (expect 0)' as check, difference
from public.wallet_reconciliation
where user_id in (
  '50000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000002'
);

rollback;
