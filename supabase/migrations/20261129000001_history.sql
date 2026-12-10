create table public.price_candles_daily (
  club_id text not null references public.clubs(id),
  day date not null,
  open numeric(18,6) not null,
  high numeric(18,6) not null,
  low numeric(18,6) not null,
  close numeric(18,6) not null,
  ticks int not null check (ticks >= 0),
  primary key (club_id, day)
);

create table public.portfolio_snapshots (
  user_id uuid not null references auth.users(id) on delete cascade,
  taken_at timestamptz not null,
  cash numeric(18,4) not null,
  holdings_value numeric(18,4) not null,
  net_worth numeric(18,4) not null,
  primary key (user_id, taken_at)
);
create index portfolio_snapshots_user_taken_idx
  on public.portfolio_snapshots (user_id, taken_at desc);

alter table public.price_candles_daily enable row level security;
alter table public.portfolio_snapshots enable row level security;

create policy "public read daily candles"
  on public.price_candles_daily for select
  to anon, authenticated using (true);

create policy "own snapshot read"
  on public.portfolio_snapshots for select
  to authenticated using (user_id = (select auth.uid()));

revoke all on public.price_candles_daily, public.portfolio_snapshots
  from anon, authenticated;
grant select on public.price_candles_daily to anon, authenticated;
grant select on public.portfolio_snapshots to authenticated;

create or replace function public.rollup_daily_candles()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.price_candles_daily (club_id, day, open, high, low, close, ticks)
  select
    p.club_id,
    (p.created_at at time zone 'UTC')::date as day,
    (array_agg(p.price order by p.created_at asc, p.id asc))[1],
    max(p.price),
    min(p.price),
    (array_agg(p.price order by p.created_at desc, p.id desc))[1],
    count(*)::int
  from public.price_ticks p
  where (p.created_at at time zone 'UTC')::date >= (
          select coalesce(
            (select min((t.created_at at time zone 'UTC')::date)
               from public.price_ticks t
               left join public.price_candles_daily c
                 on c.club_id = t.club_id
                and c.day = (t.created_at at time zone 'UTC')::date
              where t.club_id = p.club_id
                and c.club_id is null),
            (select max(c.day)
               from public.price_candles_daily c
              where c.club_id = p.club_id)
          )
        )
    and (p.created_at at time zone 'UTC')::date <=
        (now() at time zone 'UTC')::date
  group by p.club_id, (p.created_at at time zone 'UTC')::date
  on conflict (club_id, day) do update set
    open = excluded.open,
    high = excluded.high,
    low = excluded.low,
    close = excluded.close,
    ticks = excluded.ticks;
end;
$$;

revoke all on function public.rollup_daily_candles() from public, anon, authenticated;
grant execute on function public.rollup_daily_candles() to service_role;

create or replace function public.snapshot_portfolios()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_taken_at timestamptz := date_trunc('hour', now());
  v_spread numeric := public.cfg('spread');
begin
  insert into public.portfolio_snapshots
    (user_id, taken_at, cash, holdings_value, net_worth)
  select
    w.user_id,
    v_taken_at,
    round(w.cash, 4),
    coalesce(round(sum(h.qty * lp.price * (1 - v_spread / 2)), 4), 0),
    round(w.cash + coalesce(round(sum(h.qty * lp.price * (1 - v_spread / 2)), 4), 0), 4)
  from public.wallets w
  left join public.holdings h on h.user_id = w.user_id
  left join public.latest_prices lp on lp.club_id = h.club_id
  group by w.user_id, w.cash
  on conflict (user_id, taken_at) do nothing;
end;
$$;

revoke all on function public.snapshot_portfolios() from public, anon, authenticated;
grant execute on function public.snapshot_portfolios() to service_role;

create or replace function public.prune_snapshots()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.portfolio_snapshots s
  where s.taken_at < now() - interval '90 days'
    and s.taken_at <> (
      select max(s2.taken_at)
      from public.portfolio_snapshots s2
      where s2.user_id = s.user_id
        and (s2.taken_at at time zone 'UTC')::date =
            (s.taken_at at time zone 'UTC')::date
    );
end;
$$;

revoke all on function public.prune_snapshots() from public, anon, authenticated;
grant execute on function public.prune_snapshots() to service_role;

create or replace function public.price_history(p_club text, p_range text)
returns table(ts timestamptz, price numeric)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if p_range not in ('1D', '1W', '1M', '3M', 'ALL') then
    raise exception 'unsupported price history range: %', p_range;
  end if;

  if p_range in ('1D', '1W', '1M') then
    return query
    with buckets as (
      select distinct on (b.bucket)
        b.bucket as ts,
        b.price
      from (
        select
          date_bin(
            case
              when p_range = '1D' then interval '5 minutes'
              when p_range = '1W' then interval '30 minutes'
              else interval '2 hours'
            end,
            t.created_at,
            timestamptz '1970-01-01 00:00:00+00'
          ) as bucket,
          t.created_at,
          t.id,
          t.price
        from public.price_ticks t
        where t.club_id = p_club
          and t.created_at >= now() - case
            when p_range = '1D' then interval '24 hours'
            when p_range = '1W' then interval '7 days'
            else interval '30 days'
          end
      ) b
      order by b.bucket, b.created_at desc, b.id desc
    ),
    points as (
      select b.ts, b.price from buckets b
      union all
      select lp.created_at, lp.price
      from public.latest_prices lp
      where lp.club_id = p_club
    )
    select distinct on (p.ts) p.ts, p.price
    from points p
    order by p.ts, p.ts desc;
  else
    return query
    with points as (
      select c.day::timestamp at time zone 'UTC' as ts, c.close as price
      from public.price_candles_daily c
      where c.club_id = p_club
        and (p_range = 'ALL' or c.day >= ((now() at time zone 'UTC')::date - 90))
      union all
      select lp.created_at, lp.price
      from public.latest_prices lp
      where lp.club_id = p_club
    )
    select distinct on (p.ts) p.ts, p.price
    from points p
    order by p.ts, p.ts desc;
  end if;
end;
$$;

revoke all on function public.price_history(text, text) from public;
grant execute on function public.price_history(text, text) to anon, authenticated;

-- Cron (run from pg_cron after enabling it):
--   rollup hourly at minute 5:
--     select cron.schedule('rollup-daily-candles', '5 * * * *', $$select public.rollup_daily_candles()$$);
--   snapshots hourly at minute 5:
--     select cron.schedule('snapshot-portfolios', '5 * * * *', $$select public.snapshot_portfolios()$$);
--   prune ticks nightly AFTER the rollup, so rollup must always run before ticks are pruned:
--     select cron.schedule('prune-price-ticks', '15 3 * * *', $$select public.prune_price_ticks()$$);
--   prune snapshots nightly:
--     select cron.schedule('prune-snapshots', '20 3 * * *', $$select public.prune_snapshots()$$);
