begin;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
set local role authenticated;
do $$ begin
  for i in 1..200 loop
    perform public.execute_trade('KC', 'buy', 1);
  end loop;
end $$;
commit;
