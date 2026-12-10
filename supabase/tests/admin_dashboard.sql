begin;

insert into auth.users (id, email, email_confirmed_at)
values
  ('00000000-0000-0000-0000-000000000092', 'admin-dashboard@test.local', now()),
  ('00000000-0000-0000-0000-000000000093', 'regular-dashboard@test.local', now())
on conflict (id) do nothing;

insert into public.trades (user_id, club_id, side, qty, price, total, created_at)
values ('00000000-0000-0000-0000-000000000092', 'KC', 'buy', 2, 10, 20, now());

set local role anon;
do $$
begin
  if has_function_privilege('anon', 'public.admin_dashboard(text)', 'execute') then
    raise exception 'anon can execute the admin dashboard RPC';
  end if;
end
$$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000093","role":"authenticated","app_metadata":{}}',
  true);
do $$
begin
  begin
    perform public.admin_dashboard('7d');
    raise exception 'non-admin account received dashboard data';
  exception when insufficient_privilege then
    null;
  end;
end
$$;

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000092","role":"authenticated","app_metadata":{"role":"admin"}}',
  true);
do $$
declare
  v_dashboard jsonb;
begin
  v_dashboard := public.admin_dashboard('7d');
  if v_dashboard ->> 'period' <> '7d' then
    raise exception 'dashboard period was not returned';
  end if;
  if (v_dashboard #>> '{trades,total}')::bigint < 1
     or (v_dashboard #>> '{trades,buys}')::bigint < 1
     or (v_dashboard #>> '{trades,buy_volume_fxd}')::numeric < 20 then
    raise exception 'dashboard trade aggregates do not include the fixture trade';
  end if;
  if jsonb_typeof(v_dashboard -> 'market_movement') <> 'array'
     or jsonb_typeof(v_dashboard -> 'top_clubs') <> 'array'
     or jsonb_typeof(v_dashboard -> 'price_orders') <> 'array'
     or jsonb_typeof(v_dashboard -> 'feature_interest') <> 'array' then
    raise exception 'dashboard aggregate collections are missing';
  end if;
  begin
    perform public.admin_dashboard('all');
    raise exception 'unsupported dashboard period was accepted';
  exception when raise_exception then
    if sqlerrm <> 'unsupported dashboard period' then raise; end if;
  end;
end
$$;

rollback;
