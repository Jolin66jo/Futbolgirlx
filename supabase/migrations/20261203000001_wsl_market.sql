insert into public.leagues (id, name, country, season_label, club_count)
values ('WSL', 'Women''s Super League', 'England', '2026-27', 14);

with source_clubs (
  id, name, display_name, stadium, capacity, stadium_owner, stadium_status,
  shared_with, ownership_structure, men_club_link, minority_investors,
  final_rank, points, wins, draws, losses, goal_difference,
  prior_rank, prior_points, titles, promoted,
  revenue_gbp, wage_bill_gbp, net_result_gbp, reported_valuation_usd,
  valuation_method, notes
) as (
  values
    ('FUL', 'Chelsea', 'London (Fulham)', 'Stamford Bridge', 40044, 'Chelsea Pitch Owners / BlueCo', 'owned',
      'Chelsea men''s team', 'Limited Company', 'runs Chelsea men''s team', 'Alexis Ohanian bought 10% in May 2025',
      1, 27, 8, 3, 0, 24, 3, 49, 8, false,
      21310000::numeric, 14520000::numeric, -17100000::numeric, 256000000::bigint,
      'Published minority-stake valuation: £200m for 100%, converted at £1 = $1.28',
      'Moved league games to Stamford Bridge; Kingsmeadow purchased for £12.08m.'),
    ('BRD', 'Manchester City', 'Manchester (Bradford)', 'Joie Stadium', 7000, 'City Football Group', 'owned',
      'Elite Development Squad / academy', 'Limited Company', 'runs Manchester City''s men''s team', 'Integrated subsidiary',
      2, 25, 8, 1, 2, 14, 1, 55, 2, false,
      10620000::numeric, 8490000::numeric, -2830000::numeric, null::bigint,
      '5x disclosed 2024-25 standalone revenue; valuation not yet published',
      'Purpose-built senior venue.'),
    ('BRM', 'London City Lionesses', 'London (Bromley)', 'Hayes Lane', 5000, 'Bromley FC', 'leased',
      'Bromley men''s team', 'Limited Company', 'Independent — no men''s club', 'Michele Kang / Kynisca',
      3, 23, 7, 2, 2, 17, 6, 27, 0, true,
      902000::numeric, null::numeric, -10600000::numeric, null::bigint,
      '5x disclosed WSL 2 revenue; valuation not yet published',
      'Promoted for 2026-27.'),
    ('LEI', 'Manchester United', 'Leigh / Manchester', 'Progress With Unity Stadium', 12000, 'Wigan Metropolitan Borough Council', 'leased',
      'Leigh Leopards and Manchester United reserves', 'Public Limited Company', 'runs Manchester United''s men''s team', 'Integrated subsidiary',
      4, 21, 6, 3, 2, 2, 4, 43, 0, false,
      10740000::numeric, 5880000::numeric, 397000::numeric, null::bigint,
      '5x disclosed 2024-25 standalone revenue; valuation not yet published',
      ''),
    ('LEY', 'Tottenham Hotspur', 'London (Leyton / Tottenham)', 'Brisbane Road', 9271, 'Leyton Orient FC', 'leased',
      'Leyton Orient men''s team', 'Limited Company', 'runs Tottenham Hotspur''s men''s team', 'Integrated subsidiary',
      5, 20, 6, 2, 3, 9, 5, 36, 0, false,
      4410000::numeric, 4300000::numeric, -2830000::numeric, null::bigint,
      '5x disclosed 2024-25 standalone revenue; valuation not yet published',
      ''),
    ('HOL', 'Arsenal', 'London (Holloway)', 'Emirates Stadium', 60704, 'Arsenal Holdings Ltd', 'owned',
      'Arsenal men''s team', 'Limited Company', 'runs Arsenal men''s team', 'Integrated subsidiary',
      6, 15, 3, 6, 2, 0, 2, 51, 3, false,
      21540000::numeric, 11320000::numeric, 22000::numeric, null::bigint,
      '5x disclosed 2024-25 standalone revenue; valuation not yet published',
      ''),
    ('CRW', 'Brighton & Hove Albion', 'Crawley', 'Broadfield Stadium', 6134, 'Crawley Borough Council / Crawley Town FC', 'leased',
      'Crawley Town men''s team', 'Limited Company', 'runs Brighton men''s team', 'Tony Bloom funding',
      7, 14, 4, 2, 5, 1, 7, 26, 0, false,
      1340000::numeric, 5000000::numeric, -7290000::numeric, null::bigint,
      '5x disclosed 2024-25 standalone revenue; valuation not yet published',
      ''),
    ('AST', 'Aston Villa', 'Birmingham (Aston)', 'Villa Park', 42640, 'V Sports', 'owned',
      'Aston Villa men''s team', 'Limited Company', 'runs Aston Villa men''s team', 'Marc Zahr minority investment',
      8, 14, 3, 5, 3, -5, 9, 20, 0, false,
      null::numeric, 7650000::numeric, null::numeric, null::bigint,
      'No standalone valuation or revenue disclosed',
      'Revenue is consolidated in the group accounts.'),
    ('DAG', 'West Ham United', 'London (Dagenham)', 'Victoria Road', 6078, 'Dagenham & Redbridge FC', 'leased',
      'Dagenham & Redbridge men''s team', 'Limited Company', 'runs West Ham men''s team', 'Monarch Collective discussions',
      9, 13, 4, 1, 6, -8, 10, 19, 0, false,
      null::numeric, null::numeric, null::numeric, null::bigint,
      'Companies House parent exemption; no standalone valuation or revenue disclosed',
      ''),
    ('SHL', 'Liverpool', 'St Helens', 'BrewDog Stadium', 18000, 'St Helens R.F.C.', 'leased',
      'St Helens men''s and women''s rugby league', 'Limited Company', 'runs Liverpool men''s team', 'Integrated subsidiary',
      10, 12, 3, 3, 5, 1, 11, 17, 2, false,
      6130000::numeric, 3120000::numeric, 168000::numeric, null::bigint,
      '5x disclosed 2024-25 standalone revenue; valuation not yet published',
      ''),
    ('WAL', 'Everton', 'Liverpool (Walton)', 'Goodison Park', 39414, 'The Friedkin Group', 'owned',
      'Dedicated senior home', 'Limited Company', 'runs Everton men''s team', 'Integrated subsidiary',
      11, 12, 3, 3, 5, -3, 8, 23, 0, false,
      2930000::numeric, 2870000::numeric, -1280000::numeric, null::bigint,
      '5x disclosed 2024-25 standalone revenue; valuation not yet published',
      'Permanent Goodison Park move.'),
    ('BOR', 'Birmingham City', 'Birmingham (Bordesley)', 'St Andrew''s @ Knighthead Park', 29902, 'Shelby Companies Ltd', 'owned',
      'Birmingham City men''s team', 'Limited Company', 'runs Birmingham City men''s team', 'Karen Carney and Kim Clijsters',
      12, 6, 1, 3, 7, -12, null::integer, null::integer, 0, true,
      6100000::numeric, 2470000::numeric, 141000::numeric, null::bigint,
      '5x disclosed WSL 2 revenue; valuation not yet published',
      '2025-26 WSL 2 champions.'),
    ('SUT', 'Crystal Palace', 'London (Sutton)', '360 Engage Stadium', 7032, 'Sutton United FC', 'leased',
      'Sutton United men''s team', 'Limited Company', 'runs Crystal Palace men''s team', 'Integrated subsidiary',
      13, 6, 2, 3, 6, -15, null::integer, null::integer, 0, true,
      1320000::numeric, null::numeric, -1990000::numeric, null::bigint,
      '5x disclosed 2024-25 standalone revenue; valuation not yet published',
      '2025-26 WSL 2 runners-up.'),
    ('CHA', 'Charlton Athletic', 'London (Charlton)', 'The Valley', 27111, 'Global Football Partners', 'owned',
      'Charlton Athletic men''s team', 'Limited Company', 'runs Charlton Athletic men''s team', 'Integrated subsidiary',
      14, 1, 0, 1, 10, -25, null::integer, null::integer, 0, true,
      null::numeric, null::numeric, null::numeric, null::bigint,
      'No disclosed 2024-25 financial filing or valuation',
      '2025-26 WSL 2 play-off winners.')
),
valued_clubs as (
  select source_clubs.*,
         coalesce(
           reported_valuation_usd,
           case
             when revenue_gbp is not null then round(revenue_gbp * 5 * 1.28)::bigint
             when final_rank = 8 then 45000000::bigint
             when final_rank = 9 then 40000000::bigint
             when final_rank = 14 then 30000000::bigint
             else 35000000::bigint
           end
         ) as valuation_usd,
         round((0.06::numeric * (13 - (final_rank - 1) * 2)) / 13, 5) as position_adj
  from source_clubs
),
prepared_clubs as (
  select valued_clubs.*,
         round(valuation_usd::numeric / 1000000, 6) as initial_price,
         round((valuation_usd::numeric / 1000000) * (1 + position_adj), 6) as anchor_price,
         jsonb_build_object(
           'played', 11,
           'points', points,
           'wins', wins,
           'draws', draws,
           'losses', losses,
           'goalDifference', goal_difference,
           'priorRank', prior_rank,
           'priorPoints', prior_points,
           'titles', titles,
           'promoted', promoted,
           'stadiumStatus', stadium_status,
           'stadiumOwner', stadium_owner,
           'sharedWith', shared_with,
           'ownershipStructure', ownership_structure,
           'menClubLink', men_club_link,
           'minorityInvestors', minority_investors,
           'financials2024_25', jsonb_build_object(
             'revenueGbp', revenue_gbp,
             'wageBillGbp', wage_bill_gbp,
             'netResultGbp', net_result_gbp
           ),
           'valuationMethod', valuation_method,
           'usdPerGbp', 1.28,
           'source', 'Supplied by project owner',
           'asOfDate', '2026-12-02',
           'notes', notes
         ) as data
  from valued_clubs
)
insert into public.clubs (
  id, league_id, name, display_name, city, stadium, capacity, founded, first_season,
  valuation_usd, valuation_source, valuation_confidence, float_shares, initial_price,
  anchor_price, final_rank, season_label, position_adj, data
)
select
  id, 'WSL', name, display_name, display_name, stadium, capacity, null, null,
  valuation_usd, 'FutbolX valuation',
  case when reported_valuation_usd is not null then 'High' else 'Low' end,
  1000000, initial_price, anchor_price, final_rank, '2026-27', position_adj, data
from prepared_clubs;

insert into public.price_ticks (club_id, price, source)
select id, initial_price, 'seed'
from public.clubs
where league_id = 'WSL';
