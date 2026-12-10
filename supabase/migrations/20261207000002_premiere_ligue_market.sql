alter table public.clubs
  alter column valuation_confidence drop not null;

insert into public.leagues (id, name, country, season_label, club_count)
values ('PREMIERE', 'Première Ligue', 'France', '2025-26', 12)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with premiere_ligue_clubs (
  id, city_label, valuation_usd, final_rank, promoted,
  current_rank, played, wins, draws, losses,
  goals_for, goals_against, goal_difference, points
) as (
  values
    ('LYON', 'Lyon', 700000000::bigint, 1::int, false, 1, 10, 10, 0, 0, 54, 8, 46, 30),
    ('PARS', 'Paris', 850000000::bigint, 2, false, 2, 10, 8, 1, 1, 17, 6, 11, 25),
    ('PAFC', 'Paris (FC)', 150000000::bigint, 3, false, 3, 9, 7, 1, 1, 23, 11, 12, 22),
    ('MARS', 'Marseille', 90000000::bigint, 4, false, 4, 10, 4, 4, 2, 12, 15, -3, 16),
    ('NANT', 'Nantes', 80000000::bigint, 5, false, 5, 10, 4, 3, 3, 14, 11, 3, 15),
    ('FLEU', 'Fleury', 75000000::bigint, 6, false, 6, 10, 4, 3, 3, 19, 17, 2, 15),
    ('STRA', 'Strasbourg', 70000000::bigint, 7, false, 7, 10, 3, 2, 5, 17, 21, -4, 11),
    ('MONT', 'Montpellier', 65000000::bigint, 8, false, 8, 10, 2, 3, 5, 10, 16, -6, 9),
    ('HAVR', 'Le Havre', 55000000::bigint, 9, false, 9, 10, 2, 3, 5, 9, 21, -12, 9),
    ('TOUL', 'Toulouse', 60000000::bigint, null::int, true, 10, 10, 1, 3, 6, 10, 31, -21, 6),
    ('SMAL', 'Saint-Malo', 50000000::bigint, null::int, true, 11, 9, 1, 0, 8, 5, 16, -11, 3),
    ('LENS', 'Lens', 60000000::bigint, 12, false, 12, 10, 0, 3, 7, 7, 24, -17, 3)
),
prepared as (
  select
    *,
    round(valuation_usd::numeric / 10000000, 6) as initial_price,
    case
      when final_rank is null then 0::numeric
      else round((0.06::numeric * (11 - (final_rank - 1) * 2)) / 11, 5)
    end as position_adj
  from premiere_ligue_clubs
)
insert into public.clubs (
  id, league_id, name, display_name, city, stadium, capacity, founded, first_season,
  valuation_usd, valuation_source, valuation_confidence, float_shares, initial_price,
  anchor_price, final_rank, season_label, position_adj, data
)
select
  id, 'PREMIERE', city_label, city_label, city_label, null, null, null, null,
  valuation_usd, 'Futfex valuation', null, 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  final_rank, '2025-26', position_adj,
  jsonb_build_object(
    'currentRank', current_rank,
    'played', played,
    'wins', wins,
    'draws', draws,
    'losses', losses,
    'goalsFor', goals_for,
    'goalsAgainst', goals_against,
    'goalDifference', goal_difference,
    'points', points,
    'promoted', promoted,
    'season', '2025-26'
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
select c.id, c.anchor_price, 'seed'
from public.clubs c
where c.league_id = 'PREMIERE'
  and not exists (
    select 1
    from public.price_ticks t
    where t.club_id = c.id and t.source = 'seed'
  );

select public.recompute_anchors();
