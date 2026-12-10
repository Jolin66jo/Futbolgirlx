insert into public.leagues (id, name, country, season_label, club_count)
values ('BRASIL', 'Brasileirão Feminino', 'Brazil', '2026', 20)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with brasil_clubs (
  id, name, display_name, valuation_usd, final_rank,
  played, wins, draws, losses, goals_for, goals_against, goal_difference, points
) as (
  values
    ('SAOP', 'São Paulo', 'São Paulo', 50000000::bigint, 1, 17, 13, 2, 2, 31, 11, 20, 41),
    ('CORI', 'Corinthians', 'Corinthians', 50000000::bigint, 2, 17, 12, 2, 3, 42, 18, 24, 38),
    ('PALM', 'Palmeiras', 'Palmeiras', 45000000::bigint, 3, 17, 10, 6, 1, 32, 11, 21, 36),
    ('FERR', 'Ferroviária', 'Ferroviária', 22000000::bigint, 4, 17, 8, 7, 2, 23, 14, 9, 31),
    ('FLAM', 'Flamengo', 'Flamengo', 45000000::bigint, 5, 17, 8, 6, 3, 29, 20, 9, 30),
    ('BAHI', 'Bahia', 'Bahia', 35000000::bigint, 6, 17, 8, 5, 4, 30, 21, 9, 29),
    ('CRZR', 'Cruzeiro', 'Cruzeiro', 35000000::bigint, 7, 17, 7, 7, 3, 30, 19, 11, 28),
    ('GREM', 'Grêmio', 'Grêmio', 30000000::bigint, 8, 17, 8, 3, 6, 23, 16, 7, 27),
    ('INTR', 'Internacional', 'Internacional', 35000000::bigint, 9, 17, 8, 3, 6, 21, 17, 4, 27),
    ('BRAG', 'Red Bull Bragantino', 'Red Bull Bragantino', 22000000::bigint, 10, 17, 8, 2, 7, 30, 26, 4, 26),
    ('FLUM', 'Fluminense', 'Fluminense', 30000000::bigint, 11, 17, 7, 5, 5, 23, 19, 4, 26),
    ('SANT', 'Santos', 'Santos', 30000000::bigint, 12, 17, 6, 5, 6, 22, 23, -1, 23),
    ('ATMG', 'Atlético Mineiro', 'Atlético Mineiro', 30000000::bigint, 13, 17, 4, 4, 9, 17, 25, -8, 16),
    ('MIXT', 'Mixto', 'Mixto', 20000000::bigint, 14, 17, 2, 6, 9, 10, 27, -17, 12),
    ('JUVE', 'Juventude', 'Juventude', 22000000::bigint, 15, 17, 2, 5, 10, 9, 22, -13, 11),
    ('AMMG', 'América Mineiro', 'América Mineiro', 20000000::bigint, 16, 17, 1, 4, 12, 9, 34, -25, 7),
    ('VASC', 'Vasco da Gama', 'Vasco da Gama', 25000000::bigint, null, null, null, null, null, null, null, null, null),
    ('ITAB', 'Itabirito', 'Itabirito', 20000000::bigint, null, null, null, null, null, null, null, null, null),
    ('MINB', 'Minas Brasília', 'Minas Brasília', 20000000::bigint, null, null, null, null, null, null, null, null, null),
    ('PIAU', 'Atlético Piauiense', 'Atlético Piauiense', 20000000::bigint, null, null, null, null, null, null, null, null, null)
),
prepared as (
  select
    *,
    round(valuation_usd::numeric / 10000000, 6) as initial_price,
    case
      when final_rank is null then 0::numeric
      else round((0.06::numeric * (19 - (final_rank - 1) * 2)) / 19, 5)
    end as position_adj
  from brasil_clubs
)
insert into public.clubs (
  id, league_id, name, display_name, city, stadium, capacity, founded, first_season,
  valuation_usd, valuation_source, valuation_confidence, float_shares, initial_price,
  anchor_price, final_rank, season_label, position_adj, data
)
select
  id, 'BRASIL', name, display_name, display_name, null, null, null, null,
  valuation_usd, 'Futfex valuation', null, 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  final_rank, '2026', position_adj,
  case
    when final_rank is null then jsonb_build_object(
      'promoted', true,
      'season', '2026',
      'asOfDate', '2026-12-09'
    )
    else jsonb_build_object(
      'promoted', false,
      'played', played,
      'wins', wins,
      'draws', draws,
      'losses', losses,
      'goalsFor', goals_for,
      'goalsAgainst', goals_against,
      'goalDifference', goal_difference,
      'points', points,
      'season', '2026',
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
where c.league_id = 'BRASIL'
  and not exists (
    select 1
    from public.price_ticks t
    where t.club_id = c.id and t.source = 'seed'
  );

select public.recompute_anchors();
