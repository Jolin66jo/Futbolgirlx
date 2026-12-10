begin;

do $$
begin
  if has_table_privilege('anon', 'public.feature_interest_counts', 'select')
     or has_table_privilege('anon', 'public.feature_interest_counts', 'insert')
     or has_table_privilege('authenticated', 'public.feature_interest_counts', 'select')
     or has_table_privilege('authenticated', 'public.feature_interest_counts', 'update') then
    raise exception 'client roles can access feature interest counts directly';
  end if;
  if not has_function_privilege('anon', 'public.record_feature_interest(text)', 'execute')
     or not has_function_privilege('authenticated', 'public.record_feature_interest(text)', 'execute') then
    raise exception 'client roles cannot record feature interest';
  end if;
end
$$;

set local role anon;
select public.record_feature_interest('whale_tracker');
do $$
begin
  begin
    perform public.record_feature_interest('not_a_feature');
    raise exception 'unsupported feature was accepted';
  exception when others then
    if sqlerrm <> 'unsupported feature' then raise; end if;
  end;
  begin
    perform (select count(*) from public.feature_interest_counts);
    raise exception 'anonymous role read the aggregate table';
  exception when insufficient_privilege then
    null;
  end;
end
$$;
reset role;

do $$
begin
  if (select click_count from public.feature_interest_counts where feature_key = 'whale_tracker') <> 1 then
    raise exception 'feature click was not counted exactly once';
  end if;
  if (select count(*) from public.feature_interest_counts) <> 4 then
    raise exception 'unexpected feature interest keys are stored';
  end if;
end
$$;

rollback;
