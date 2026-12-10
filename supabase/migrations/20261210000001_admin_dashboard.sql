create index trades_created_at_dashboard_idx on public.trades (created_at);
create index price_ticks_created_at_dashboard_idx on public.price_ticks (created_at);

create function public.admin_dashboard(p_period text default '7d') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_since timestamptz;
  v_bucket interval;
  v_result jsonb;
begin
  if auth.uid() is null
     or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  if p_period is null or p_period not in ('24h', '7d', '30d') then
    raise exception 'unsupported dashboard period';
  end if;

  v_since := now() - case p_period
    when '24h' then interval '24 hours'
    when '7d' then interval '7 days'
    else interval '30 days'
  end;
  v_bucket := case p_period
    when '24h' then interval '1 hour'
    when '7d' then interval '6 hours'
    else interval '1 day'
  end;

  select jsonb_build_object(
    'period', p_period,
    'generated_at', now(),
    'market_movement', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'bucket_at', movement.bucket_at,
          'average_change_pct', round(movement.average_change_pct, 4)
        ) order by movement.bucket_at
      )
      from (
        select bucket_at, avg((close_price / nullif(open_price, 0) - 1) * 100) as average_change_pct
        from (
          select
            date_bin(v_bucket, t.created_at, timestamptz '1970-01-01 00:00:00+00') as bucket_at,
            t.club_id,
            (array_agg(t.price order by t.created_at, t.id))[1] as open_price,
            (array_agg(t.price order by t.created_at desc, t.id desc))[1] as close_price
          from public.price_ticks t
          where t.created_at >= v_since
          group by 1, 2
        ) per_club
        group by bucket_at
      ) movement
    ), '[]'::jsonb),
    'trades', (
      select jsonb_build_object(
        'total', count(*),
        'buys', count(*) filter (where t.side = 'buy'),
        'sells', count(*) filter (where t.side = 'sell'),
        'buy_volume_fxd', coalesce(round(sum(t.total) filter (where t.side = 'buy'), 2), 0),
        'sell_volume_fxd', coalesce(round(sum(t.total) filter (where t.side = 'sell'), 2), 0),
        'shares_traded', coalesce(sum(t.qty), 0)
      )
      from public.trades t
      where t.created_at >= v_since
    ),
    'top_clubs', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'ticker', activity.club_id,
          'trade_count', activity.trade_count,
          'volume_fxd', round(activity.volume_fxd, 2)
        ) order by activity.trade_count desc, activity.volume_fxd desc, activity.club_id
      )
      from (
        select t.club_id, count(*) as trade_count, sum(t.total) as volume_fxd
        from public.trades t
        where t.created_at >= v_since
        group by t.club_id
        order by count(*) desc, sum(t.total) desc, t.club_id
        limit 5
      ) activity
    ), '[]'::jsonb),
    'price_orders', (
      select jsonb_agg(jsonb_build_object('status', statuses.status, 'count', statuses.order_count)
                       order by statuses.status)
      from (
        select s.status, count(o.id) as order_count
        from (values ('open'), ('processing'), ('filled'), ('cancelled'), ('failed')) as s(status)
        left join public.price_orders o
          on o.status = s.status and o.created_at >= v_since
        group by s.status
      ) statuses
    ),
    'feature_interest', coalesce((
      select jsonb_agg(jsonb_build_object(
        'feature_key', c.feature_key,
        'click_count', c.click_count,
        'updated_at', c.updated_at
      ) order by c.feature_key)
      from public.feature_interest_counts c
    ), '[]'::jsonb),
    'accounts', (
      select jsonb_build_object(
        'total', count(*),
        'email_verified', count(*) filter (where u.email_confirmed_at is not null)
      )
      from auth.users u
    )
  ) into v_result;

  return v_result;
end
$$;

revoke all on function public.admin_dashboard(text) from public, anon, authenticated;
grant execute on function public.admin_dashboard(text) to authenticated;
