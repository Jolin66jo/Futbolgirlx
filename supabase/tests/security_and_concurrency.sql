-- Security and concurrency checks. Everything rolls back.
begin;

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000001', 'security-a@test.local', now()),
  ('00000000-0000-0000-0000-000000000002', 'security-b@test.local', now())
on conflict (id) do nothing;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
set local role authenticated;
select public.execute_trade('KC', 'buy', 10) as user_a_bought;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
select 'B wallet rows' as check, count(*) as rows from public.wallets;
select 'B holding rows' as check, count(*) as rows from public.holdings;
select 'B trade rows' as check, count(*) as rows from public.trades;
select 'B ledger rows' as check, count(*) as rows from public.ledger;

reset role;
set local role anon;
select 'anon clubs readable' as check, count(id) as rows from public.clubs;
select 'anon price_ticks readable' as check, count(*) as rows from public.price_ticks;
select 'anon latest_prices readable' as check, count(*) as rows from public.latest_prices;

do $$ begin
  if has_table_privilege('anon', 'public.clubs', 'select') then
    raise exception 'FAIL: anon has table-level SELECT on clubs';
  end if;
  if has_column_privilege('anon', 'public.clubs', 'name', 'select') then
    raise exception 'FAIL: anon can read official club names';
  end if;
  if has_column_privilege('anon', 'public.clubs', 'data', 'select') then
    raise exception 'FAIL: anon can read unsanitized club metadata';
  end if;
  if has_column_privilege('anon', 'public.clubs', 'valuation_confidence', 'select') then
    raise exception 'FAIL: anon can read valuation confidence';
  end if;
  if not has_column_privilege('anon', 'public.clubs', 'display_name', 'select') then
    raise exception 'FAIL: anon cannot read approved club labels';
  end if;
  if has_column_privilege('authenticated', 'public.clubs', 'name', 'select') then
    raise exception 'FAIL: authenticated can read official club names';
  end if;
  if has_column_privilege('authenticated', 'public.clubs', 'data', 'select') then
    raise exception 'FAIL: authenticated can read unsanitized club metadata';
  end if;
  raise notice 'ok, public club access excludes official names';
end $$;

do $$ begin
  perform count(*) from public.wallets;
  raise exception 'FAIL: anon can read wallets';
exception when insufficient_privilege then raise notice 'ok, anon wallets blocked'; end $$;
do $$ begin
  perform count(*) from public.holdings;
  raise exception 'FAIL: anon can read holdings';
exception when insufficient_privilege then raise notice 'ok, anon holdings blocked'; end $$;
do $$ begin
  perform count(*) from public.trades;
  raise exception 'FAIL: anon can read trades';
exception when insufficient_privilege then raise notice 'ok, anon trades blocked'; end $$;
do $$ begin
  perform count(*) from public.ledger;
  raise exception 'FAIL: anon can read ledger';
exception when insufficient_privilege then raise notice 'ok, anon ledger blocked'; end $$;
do $$ begin
  perform count(*) from public.profiles;
  raise exception 'FAIL: anon can read profiles';
exception when insufficient_privilege then raise notice 'ok, anon profiles blocked'; end $$;
do $$ begin
  perform count(*) from public.watchlists;
  raise exception 'FAIL: anon can read watchlists';
exception when insufficient_privilege then raise notice 'ok, anon watchlists blocked'; end $$;

reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
set local role authenticated;
select public.execute_trade('KC', 'sell', 10) as sold_all;
select 'KC holding after sell-all' as check, count(*) as rows
from public.holdings
where club_id = 'KC';

reset role;
set local role service_role;
create temporary table tick_before on commit drop as
select club_id, count(*) as rows from public.price_ticks group by club_id;

select public.tick_prices();

select c.id as club,
       (select count(*) from public.price_ticks p where p.club_id = c.id) -
       (select rows from tick_before b where b.club_id = c.id) as new_rows,
       lp.price,
       c.initial_price,
       c.initial_price * 0.5 as floor,
       c.initial_price * 2.0 as cap
from public.clubs c
join public.latest_prices lp on lp.club_id = c.id
order by c.id;

select 'tick rows per club (expect 1)' as check, count(*) as clubs_with_wrong_new_row_count
from (
  select c.id
  from public.clubs c
  left join public.price_ticks p on p.club_id = c.id
  group by c.id
  having count(*) - coalesce((select rows from tick_before b where b.club_id = c.id), 0) != 1
) wrong;

select 'tick price bounds violations (expect 0)' as check, count(*) as violations
from public.latest_prices lp
join public.clubs c on c.id = lp.club_id
where lp.price < c.initial_price * 0.5
   or lp.price > c.initial_price * 2.0;

rollback;
