-- Smoke test. Run after `supabase db reset` (applies migrations and seed.sql). Everything rolls back.
begin;
insert into auth.users (id, email, email_confirmed_at)
values ('00000000-0000-0000-0000-0000000000a1', 'a@test.local', now());
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);
set local role authenticated;

select 'wallet after signup (expect 10000)' as check, cash from public.wallets;
select public.execute_trade('KC', 'buy', 10)  as buy_10;
select public.execute_trade('KC', 'sell', 4)  as sell_4;
select 'holding (expect qty 6)' as check, qty, avg_cost from public.holdings where club_id = 'KC';
select 'reconciliation difference (expect 0)' as check, difference from public.wallet_reconciliation;

do $$ begin perform public.execute_trade('KC', 'sell', 100);
  raise exception 'FAIL: oversell was allowed';
exception when others then raise notice 'ok, oversell blocked: %', sqlerrm; end $$;
do $$ begin perform public.execute_trade('KC', 'buy', 100000);
  raise exception 'FAIL: unaffordable buy was allowed';
exception when others then raise notice 'ok, unaffordable buy blocked: %', sqlerrm; end $$;
do $$ begin update public.wallets set cash = 999999;
  raise exception 'FAIL: direct wallet write was allowed';
exception when others then raise notice 'ok, direct wallet write blocked: %', sqlerrm; end $$;
do $$ begin perform public.tick_prices();
  raise exception 'FAIL: users can run the price tick';
exception when others then raise notice 'ok, tick blocked for users: %', sqlerrm; end $$;
rollback;