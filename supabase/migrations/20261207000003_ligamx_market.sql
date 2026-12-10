insert into public.leagues (id, name, country, season_label, club_count)
values ('LIGAMX', 'Liga MX Femenil', 'Mexico', '2025-26', 18)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with ligamx_clubs (
  id, name, display_name, valuation_usd, final_rank,
  played, wins, draws, losses, goals_for, goals_against, goal_difference, points
) as (
  values
    ('AMER', 'América', 'América', 90000000::bigint, 1, 34, 25, 5, 4, 100, 35, 65, 80),
    ('UANL', 'Tigres UANL', 'Tigres UANL', 90000000::bigint, 2, 34, 24, 7, 3, 101, 24, 77, 79),
    ('PACH', 'Pachuca', 'Pachuca', 60000000::bigint, 3, 34, 24, 6, 4, 106, 35, 71, 78),
    ('MTY', 'Monterrey', 'Monterrey', 90000000::bigint, 4, 34, 22, 6, 6, 77, 32, 45, 72),
    ('TOLU', 'Toluca', 'Toluca', 55000000::bigint, 5, 34, 20, 8, 6, 73, 43, 30, 68),
    ('GUAD', 'Guadalajara', 'Guadalajara', 80000000::bigint, 6, 34, 19, 10, 5, 56, 30, 26, 67),
    ('CAZL', 'Cruz Azul', 'Cruz Azul', 60000000::bigint, 7, 34, 17, 8, 9, 80, 46, 34, 59),
    ('JUAR', 'Juárez', 'Juárez', 35000000::bigint, 8, 34, 15, 11, 8, 51, 35, 16, 56),
    ('SLP', 'Atlético San Luis', 'Atlético San Luis', 35000000::bigint, 9, 34, 13, 7, 14, 44, 59, -15, 46),
    ('UNAM', 'Pumas UNAM', 'Pumas UNAM', 55000000::bigint, 10, 34, 13, 6, 15, 58, 61, -3, 45),
    ('LEON', 'León', 'León', 45000000::bigint, 11, 34, 12, 7, 15, 64, 68, -4, 43),
    ('TIJU', 'Tijuana', 'Tijuana', 35000000::bigint, 12, 34, 12, 7, 15, 50, 56, -6, 43),
    ('ATLS', 'Atlas', 'Atlas', 45000000::bigint, 13, 34, 9, 7, 18, 50, 73, -23, 34),
    ('TORR', 'Santos Laguna', 'Santos Laguna', 35000000::bigint, 14, 34, 5, 6, 23, 33, 69, -36, 21),
    ('MAZA', 'Mazatlán', 'Mazatlán', 30000000::bigint, 15, 34, 5, 5, 24, 28, 85, -57, 20),
    ('QUER', 'Querétaro', 'Querétaro', 30000000::bigint, 16, 34, 4, 6, 24, 28, 96, -68, 18),
    ('PUEB', 'Puebla', 'Puebla', 35000000::bigint, 17, 34, 4, 5, 25, 19, 89, -70, 17),
    ('NECA', 'Necaxa', 'Necaxa', 30000000::bigint, 18, 34, 3, 3, 28, 20, 102, -82, 12)
),
prepared as (
  select
    *,
    round(valuation_usd::numeric / 10000000, 6) as initial_price,
    case
      when final_rank is null then 0::numeric
      else round((0.06::numeric * (17 - (final_rank - 1) * 2)) / 17, 5)
    end as position_adj
  from ligamx_clubs
)
insert into public.clubs (
  id, league_id, name, display_name, city, stadium, capacity, founded, first_season,
  valuation_usd, valuation_source, valuation_confidence, float_shares, initial_price,
  anchor_price, final_rank, season_label, position_adj, data
)
select
  id, 'LIGAMX', name, display_name, display_name, null, null, null, null,
  valuation_usd, 'Futfex valuation', null, 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  final_rank, '2025-26', position_adj,
  jsonb_build_object(
    'played', played,
    'wins', wins,
    'draws', draws,
    'losses', losses,
    'goalsFor', goals_for,
    'goalsAgainst', goals_against,
    'goalDifference', goal_difference,
    'points', points,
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
where c.league_id = 'LIGAMX'
  and not exists (
    select 1
    from public.price_ticks t
    where t.club_id = c.id and t.source = 'seed'
  );

select public.recompute_anchors();
