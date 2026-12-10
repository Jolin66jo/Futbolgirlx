insert into public.leagues (id, name, country, season_label, club_count)
values ('LIGAF', 'Liga F', 'Spain', '2025-26', 16)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with liga_f_clubs (
  id, display_name, valuation_usd, final_rank, promoted
) as (
  values
    ('BARC', 'Barcelona', 900000000::bigint, 1::int, false),
    ('MADR', 'Madrid', 600000000::bigint, 2, false),
    ('SANS', 'San Sebastián', 100000000::bigint, 3, false),
    ('TEN', 'Tenerife', 65000000::bigint, 4, false),
    ('ATLM', 'Madrid (Atlético)', 180000000::bigint, 5, false),
    ('GRAN', 'Granada', 70000000::bigint, 6, false),
    ('BILB', 'Bilbao', 110000000::bigint, 7, false),
    ('SEV', 'Seville', 85000000::bigint, 8, false),
    ('MCFF', 'Madrid (CFF)', 60000000::bigint, 9, false),
    ('BADA', 'Badalona', 55000000::bigint, 10, false),
    ('ESPY', 'Barcelona (Espanyol)', 75000000::bigint, 11, false),
    ('CORU', 'A Coruña', 65000000::bigint, 12, false),
    ('EIB', 'Eibar', 55000000::bigint, 13, false),
    ('LOGR', 'Logroño', 50000000::bigint, 14, false),
    ('VALE', 'Valencia', 90000000::bigint, null::int, true),
    ('ALAV', 'Vitoria-Gasteiz', 60000000::bigint, null::int, true)
),
prepared as (
  select
    *,
    round(valuation_usd::numeric / 10000000, 6) as initial_price,
    case
      when final_rank is null then 0::numeric
      else round((0.06::numeric * (15 - (final_rank - 1) * 2)) / 15, 5)
    end as position_adj
  from liga_f_clubs
)
insert into public.clubs (
  id, league_id, name, display_name, city, valuation_usd, valuation_source,
  valuation_confidence, float_shares, initial_price, anchor_price,
  final_rank, season_label, position_adj, data
)
select
  id, 'LIGAF', display_name, display_name, display_name, valuation_usd,
  'Futfex valuation', 'Low', 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  final_rank, '2025-26', position_adj,
  jsonb_build_object(
    'promoted', promoted,
    'valuationMethod', 'Owner-supplied valuation (USD)',
    'source', 'Supplied by project owner',
    'asOfDate', '2026-12-07'
  )
from prepared
on conflict (id) do update set
  league_id = excluded.league_id,
  name = excluded.name,
  display_name = excluded.display_name,
  city = excluded.city,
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
select id, anchor_price, 'seed'
from public.clubs
where league_id = 'LIGAF';

select public.recompute_anchors();
