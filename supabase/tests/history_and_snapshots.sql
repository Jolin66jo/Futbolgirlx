-- History and snapshot checks. Everything rolls back.
begin;

insert into auth.users (id, email, email_confirmed_at) values
  ('10000000-0000-0000-0000-000000000001', 'history-a@test.local', now()),
  ('10000000-0000-0000-0000-000000000002', 'history-b@test.local', now())
on conflict (id) do nothing;

-- Backdated candle source ticks.
insert into public.price_ticks (club_id, price, source, created_at) values
  ('KC', 10.00, 'seed', '2026-11-20 10:01:00+00'),
  ('KC', 12.00, 'tick', '2026-11-20 10:10:00+00'),
  ('KC', 9.50,  'tick', '2026-11-20 11:30:00+00'),
  ('KC', 11.25, 'trade','2026-11-20 12:45:00+00');

reset role;
set local role service_role;
select public.rollup_daily_candles();

select 'backdated candle values' as check, club_id, day, open, high, low, close, ticks
from public.price_candles_daily
where club_id = 'KC' and day = '2026-11-20';

create temporary table candle_before on commit drop as
select club_id, day, open, high, low, close, ticks
from public.price_candles_daily;

select public.rollup_daily_candles();

select 'rollup idempotent' as check,
       count(*) as mismatches
from (
  select club_id, day, open, high, low, close, ticks
  from public.price_candles_daily
  except
  select club_id, day, open, high, low, close, ticks
  from candle_before
) changed;

select public.snapshot_portfolios();

reset role;
set local role anon;

select 'anon candles' as check, count(*) as rows
from public.price_candles_daily;

do $$ begin
  perform count(*) from public.portfolio_snapshots;
  raise exception 'FAIL: anon can read portfolio snapshots';
exception when insufficient_privilege then
  raise notice 'ok, anon snapshots blocked';
end $$;

select 'anon price history 1D' as check, count(*) as rows
from public.price_history('KC', '1D');
select 'anon price history 1W' as check, count(*) as rows
from public.price_history('KC', '1W');
select 'anon price history 1M' as check, count(*) as rows
from public.price_history('KC', '1M');
select 'anon price history 3M' as check, count(*) as rows
from public.price_history('KC', '3M');
select 'anon price history ALL' as check, count(*) as rows
from public.price_history('KC', 'ALL');

do $$ begin
  perform * from public.price_history('KC', 'BAD');
  raise exception 'FAIL: bad range was accepted';
exception when raise_exception then
  raise notice 'ok, bad range rejected';
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select 'A snapshot isolation' as check, count(*) as rows
from public.portfolio_snapshots;
select 'A cannot see B' as check, count(*) as rows
from public.portfolio_snapshots
where user_id = '10000000-0000-0000-0000-000000000002';

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select 'B snapshot isolation' as check, count(*) as rows
from public.portfolio_snapshots;

reset role;
set local role service_role;
select public.snapshot_portfolios();

create temporary table snapshot_count_before on commit drop as
select user_id, taken_at, cash, holdings_value, net_worth
from public.portfolio_snapshots;

select public.snapshot_portfolios();

select 'snapshot idempotent within hour' as check,
       count(*) as rows
from (
  select user_id, taken_at, cash, holdings_value, net_worth
  from public.portfolio_snapshots
  except
  select user_id, taken_at, cash, holdings_value, net_worth
  from snapshot_count_before
) changed;

select 'snapshot net worth formula' as check,
       count(*) as violations
from public.portfolio_snapshots
where net_worth <> cash + holdings_value;

reset role;
set local role authenticated;

do $$ begin
  perform public.rollup_daily_candles();
  raise exception 'FAIL: authenticated executed rollup';
exception when insufficient_privilege then
  raise notice 'ok, authenticated rollup blocked';
end $$;

do $$ begin
  perform public.snapshot_portfolios();
  raise exception 'FAIL: authenticated executed snapshot';
exception when insufficient_privilege then
  raise notice 'ok, authenticated snapshot blocked';
end $$;

do $$ begin
  perform public.prune_snapshots();
  raise exception 'FAIL: authenticated executed prune';
exception when insufficient_privilege then
  raise notice 'ok, authenticated prune blocked';
end $$;

rollback;
