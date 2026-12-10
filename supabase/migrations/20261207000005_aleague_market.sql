insert into public.leagues (id, name, country, season_label, club_count)
values ('AUSW', 'A-League Women', 'Australia', '2025-26', 11)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with aleague_clubs (id, name, valuation_usd) as (
  values
    ('MELC', 'Melbourne City', 40000000::bigint),
    ('MELV', 'Melbourne Victory', 35000000::bigint),
    ('SYDN', 'Sydney FC', 35000000::bigint),
    ('WELL', 'Wellington Phoenix', 30000000::bigint),
    ('BRIS', 'Brisbane Roar', 28000000::bigint),
    ('WSYD', 'Western Sydney Wanderers', 27000000::bigint),
    ('ADEL', 'Adelaide United', 26000000::bigint),
    ('PERT', 'Perth Glory', 24000000::bigint),
    ('CCST', 'Central Coast Mariners', 22000000::bigint),
    ('NEWC', 'Newcastle Jets', 22000000::bigint),
    ('CANB', 'Canberra United', 22000000::bigint)
),
prepared as (
  select
    *,
    round(valuation_usd::numeric / 10000000, 6) as initial_price,
    0::numeric as position_adj
  from aleague_clubs
)
insert into public.clubs (
  id, league_id, name, display_name, city, stadium, capacity, founded, first_season,
  valuation_usd, valuation_source, valuation_confidence, float_shares, initial_price,
  anchor_price, final_rank, season_label, position_adj, data
)
select
  id, 'AUSW', name, 'n/a', 'n/a', null, null, null, null,
  valuation_usd, 'Futfex valuation', null, 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  null, '2025-26', position_adj,
  jsonb_build_object(
    'season', '2025-26',
    'asOfDate', '2026-12-09'
  )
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
where c.league_id = 'AUSW'
  and not exists (
    select 1
    from public.price_ticks t
    where t.club_id = c.id and t.source = 'seed'
  );

select public.recompute_anchors();
