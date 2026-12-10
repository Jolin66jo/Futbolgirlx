create table public.feature_interest_counts (
  feature_key text primary key check (feature_key in (
    'whale_tracker',
    'futfex_pro_subscription',
    'private_leagues',
    'halftime_boosters'
  )),
  click_count bigint not null default 0 check (click_count >= 0),
  updated_at timestamptz not null default now()
);

alter table public.feature_interest_counts enable row level security;
revoke all on public.feature_interest_counts from public, anon, authenticated;

insert into public.feature_interest_counts (feature_key)
values
  ('whale_tracker'),
  ('futfex_pro_subscription'),
  ('private_leagues'),
  ('halftime_boosters');

create function public.record_feature_interest(p_feature_key text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_feature_key is null or p_feature_key not in (
    'whale_tracker',
    'futfex_pro_subscription',
    'private_leagues',
    'halftime_boosters'
  ) then
    raise exception 'unsupported feature';
  end if;

  insert into public.feature_interest_counts as counts (feature_key, click_count, updated_at)
  values (p_feature_key, 1, now())
  on conflict (feature_key) do update set
    click_count = counts.click_count + 1,
    updated_at = now();
end
$$;

revoke all on function public.record_feature_interest(text) from public, anon, authenticated;
grant execute on function public.record_feature_interest(text) to anon, authenticated;
