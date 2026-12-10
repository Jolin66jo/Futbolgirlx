insert into public.leagues (id, name, country, season_label, club_count)
values ('SERIEA', 'Serie A Femminile', 'Italy', '2025-26', 12)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with serie_a_clubs (id, valuation_usd, final_rank) as (
  values
    ('TORI', 110000000::bigint, null::int),
    ('ROMA', 100000000::bigint, null::int),
    ('INTE', 90000000::bigint, null::int),
    ('MILN', 90000000::bigint, null::int),
    ('FIOR', 70000000::bigint, null::int),
    ('COMO', 55000000::bigint, null::int),
    ('NAPL', 55000000::bigint, null::int),
    ('LAZI', 50000000::bigint, null::int),
    ('SASS', 40000000::bigint, null::int),
    ('PARM', 40000000::bigint, null::int),
    ('COMW', 40000000::bigint, 8::int),
    ('TERN', 35000000::bigint, null::int)
),
prepared as (
  select
    *,
    round(valuation_usd::numeric / 10000000, 6) as initial_price,
    case
      when final_rank is null then 0::numeric
      else round((0.06::numeric * (11 - (final_rank - 1) * 2)) / 11, 5)
    end as position_adj
  from serie_a_clubs
)
insert into public.clubs (
  id, league_id, name, display_name, city, stadium, capacity, founded, first_season,
  valuation_usd, valuation_source, valuation_confidence, float_shares, initial_price,
  anchor_price, final_rank, season_label, position_adj, data
)
select
  id, 'SERIEA', 'n/a', 'n/a', 'n/a', null, null, null, null,
  valuation_usd, 'Futfex valuation', null, 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  final_rank, '2025-26', position_adj,
  case
    when id = 'COMO' then jsonb_build_object(
      'promoted', true,
      'season', '2025-26',
      'asOfDate', '2026-12-09'
    )
    else jsonb_build_object(
      'season', '2025-26',
      'asOfDate', '2026-12-09'
    )
  end
from prepared
on conflict (id) do update set
  league_id = excluded.league_id,
  name = excluded.name,
  display_name = excluded.display_name,
  city = excluded.city,
  stadium = excluded.stadium,
  capacity = excluded.capacity,
  founded = excluded.founded,
  first_season = excluded.first_season,
  valuation_usd = excluded.valuation_usd,
  valuation_source = excluded.valuation_source,
  valuation_confidence = excluded.valuation_confidence,
  float_shares = excluded.float_shares,
  initial_price = excluded.initial_price,
  anchor_price = excluded.anchor_price,
  final_rank = excluded.final_rank,
  season_label = excluded.season_label,
  position_adj = excluded.position_adj,
  data = excluded.data;

insert into public.price_ticks (club_id, price, source)
select c.id, c.initial_price, 'seed'
from public.clubs c
where c.league_id = 'SERIEA'
  and not exists (
    select 1
    from public.price_ticks t
    where t.club_id = c.id and t.source = 'seed'
  );

select public.recompute_anchors();
