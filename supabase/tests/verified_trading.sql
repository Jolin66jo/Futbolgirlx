-- Unverified users cannot create any trade-side effects; verified users can trade.
begin;

insert into auth.users (id, email) values
  ('90000000-0000-0000-0000-000000000001', 'unverified-trader@test.local');
insert into auth.users (id, email, email_confirmed_at) values
  ('90000000-0000-0000-0000-000000000002', 'verified-trader@test.local', now());

select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000001', true);
set local role authenticated;

do $$
declare
  v_rejected boolean := false;
  v_cash numeric;
  v_shares_held bigint;
  v_price numeric;
begin
  select cash into v_cash from public.wallets
  where user_id = '90000000-0000-0000-0000-000000000001';
  select shares_held into v_shares_held from public.clubs where id = 'KC';
  select price into v_price from public.latest_prices where club_id = 'KC';

  begin
    perform public.execute_trade('KC', 'buy', 1);
  exception when insufficient_privilege then
    if sqlerrm = 'email not verified' then
      v_rejected := true;
    else
      raise;
    end if;
  end;

  if not v_rejected then raise exception 'FAIL: unverified trade was not rejected'; end if;
  if (select count(*) from public.trades
      where user_id = '90000000-0000-0000-0000-000000000001') <> 0 then
    raise exception 'FAIL: unverified trade inserted a trade row';
  end if;
  if (select cash from public.wallets
      where user_id = '90000000-0000-0000-0000-000000000001') <> v_cash then
    raise exception 'FAIL: unverified trade changed wallet cash';
  end if;
  if (select shares_held from public.clubs where id = 'KC') <> v_shares_held then
    raise exception 'FAIL: unverified trade changed shares held';
  end if;
  if (select price from public.latest_prices where club_id = 'KC') <> v_price then
    raise exception 'FAIL: unverified trade changed the market price';
  end if;
end
$$;

reset role;
select set_config('request.jwt.claim.sub', '90000000-0000-0000-0000-000000000002', true);
set local role authenticated;
select public.execute_trade('KC', 'buy', 1) as verified_user_trade;
do $$
begin
  if (select count(*) from public.trades
      where user_id = '90000000-0000-0000-0000-000000000002') <> 1 then
    raise exception 'FAIL: verified trade was not recorded';
  end if;
end
$$;

rollback;
