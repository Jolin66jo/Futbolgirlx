update public.clubs
set valuation_confidence = 'High';

update public.clubs
set valuation_source = case
  when valuation_source like 'Forbes 2026%' then 'Forbes 2026'
  else 'FutbolX valuation'
end;

update public.clubs
set float_shares = 10000000
where league_id = 'NWSL';

insert into public.leagues (id, name, country, season_label, club_count)
values ('DAMALLSVENSKAN', 'Damallsvenskan', 'Sweden', '2027', 14)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with swedish_clubs (
  id, name, display_name, city, stadium, valuation_usd, final_rank, position_adj,
  status_2027, stadium_status, stadium_owner, ownership_structure, men_club_link,
  club_revenue_2025_tkr, womens_revenue_2025_tkr, womens_result_2025_tkr, club_equity_2025_tkr,
  season_2026, valuation_method, notes
) as (
  values
    ('BKH', 'BK Häcken FF', 'Gothenburg', 'Gothenburg', 'Nordic Wellness Arena', 17020000::bigint, 1, 0.06000::numeric, 'returning', 'leased', 'Higab (City of Gothenburg)', 'association (subsidiary of BK Häcken)', 'run by the men''s club', null::numeric, 43518::numeric, -1130::numeric, 259::numeric,
      '{"s":2026,"played":26,"w":23,"d":2,"l":1,"gf":82,"ga":16,"pts":71,"rank":1,"po":"Champions; UEFA Women''s Champions League"}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', 'Club-wide revenue was supplied only as a bracket (100,000-499,999 tkr).'),
    ('HIF', 'Hammarby Fotboll', 'Stockholm', 'Stockholm', 'Hammarby IP', 12640000::bigint, 2, 0.05077::numeric, 'returning', 'leased', 'City of Stockholm', 'company (Hammarby Fotboll AB)', 'same entity as men''s team', 414319::numeric, 32325::numeric, -13888::numeric, 113259::numeric,
      '{"s":2026,"played":26,"w":21,"d":2,"l":3,"gf":64,"ga":13,"pts":65,"rank":2,"po":"UEFA Women''s Champions League"}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', '51.24% voting control held by the members'' association.'),
    ('MFF', 'Malmö FF', 'Malmö', 'Malmö', 'Mobill Stadion', 2190000::bigint, 3, 0.04154::numeric, 'returning', 'owned', 'MFF Event AB (100% Malmö FF)', 'association', 'same club', 543284::numeric, 5591::numeric, -25320::numeric, 675062::numeric,
      '{"s":2026,"played":26,"w":13,"d":9,"l":4,"gf":48,"ga":20,"pts":48,"rank":3,"po":"UEFA Women''s Champions League"}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', ''),
    ('AIK', 'AIK Fotboll', 'Solna', 'Solna', 'Skytteholms IP', 960000::bigint, 4, 0.03231::numeric, 'returning', 'leased', 'City of Solna', 'company (AIK Fotboll AB, listed)', 'same entity as men''s team', 260339::numeric, 2448::numeric, -17844::numeric, 32828::numeric,
      '{"s":2026,"played":26,"w":13,"d":5,"l":8,"gf":48,"ga":37,"pts":44,"rank":4,"po":""}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', ''),
    ('KDF', 'Kristianstads DFF', 'Kristianstad', 'Kristianstad', 'Kristianstads Fotbollsarena', 5630000::bigint, 5, 0.02308::numeric, 'returning', 'leased', 'Kristianstad Municipality', 'association', 'independent (women only)', 14396::numeric, 14396::numeric, 915::numeric, 1202::numeric,
      '{"s":2026,"played":26,"w":11,"d":5,"l":10,"gf":44,"ga":40,"pts":38,"rank":5,"po":""}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', ''),
    ('VIT', 'Vittsjö GIK', 'Vittsjö', 'Vittsjö (Hässleholm Municipality)', 'Vittsjö IP', 4670000::bigint, 6, 0.01385::numeric, 'returning', 'leased', 'Hässleholm Municipality', 'association (multi-sport)', 'independent (no men''s elite team)', 11935::numeric, 11935::numeric, 29::numeric, 347::numeric,
      '{"s":2026,"played":26,"w":10,"d":6,"l":10,"gf":35,"ga":37,"pts":36,"rank":6,"po":""}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', ''),
    ('BPK', 'IF Brommapojkarna', 'Stockholm', 'Stockholm', 'Grimsta IP', 1720000::bigint, 7, 0.00462::numeric, 'returning', 'leased', 'City of Stockholm', 'association', 'same club', null::numeric, 4405::numeric, -7528::numeric, 72031::numeric,
      '{"s":2026,"played":26,"w":11,"d":2,"l":13,"gf":39,"ga":49,"pts":35,"rank":7,"po":""}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', 'Club-wide revenue not public.'),
    ('DIF', 'Djurgårdens IF', 'Stockholm', 'Stockholm', 'Stockholms Stadion', 3660000::bigint, 8, -0.00462::numeric, 'returning', 'leased', 'City of Stockholm', 'company (Djurgårdens Elitfotboll AB)', 'same entity as men''s team', 266293::numeric, 9355::numeric, -15954::numeric, 334038::numeric,
      '{"s":2026,"played":26,"w":10,"d":4,"l":12,"gf":34,"ga":40,"pts":34,"rank":8,"po":""}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', ''),
    ('ESK', 'Eskilstuna United DFF', 'Eskilstuna', 'Eskilstuna', 'Tunavallen', 3150000::bigint, 9, -0.01385::numeric, 'returning', 'leased', 'Eskilstuna Municipality', 'association', 'independent (women only)', 8043::numeric, 8043::numeric, 982::numeric, 1762::numeric,
      '{"s":2026,"played":26,"w":10,"d":3,"l":13,"gf":23,"ga":33,"pts":33,"rank":9,"po":""}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', 'Played in Elitettan in 2025.'),
    ('PIF', 'Piteå IF DFF', 'Piteå', 'Piteå', 'LF Arena', 6850000::bigint, 10, -0.02308::numeric, 'returning', 'leased', 'Piteå Municipality', 'association', 'separate from the men''s club', 17510::numeric, 17510::numeric, -176::numeric, 28::numeric,
      '{"s":2026,"played":26,"w":7,"d":7,"l":12,"gf":29,"ga":37,"pts":28,"rank":10,"po":""}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', ''),
    ('IFKN', 'IFK Norrköping', 'Norrköping', 'Norrköping', 'Norrköpings Idrottspark', 1660000::bigint, 11, -0.03231::numeric, 'returning', 'owned', 'AB Norrköpings Idrottspark (100% IFK Norrköping)', 'association', 'same club', 138262::numeric, 4255::numeric, -13744::numeric, 68028::numeric,
      '{"s":2026,"played":26,"w":6,"d":10,"l":10,"gf":28,"ga":39,"pts":28,"rank":11,"po":""}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', ''),
    ('FCR', 'FC Rosengård', 'Malmö', 'Malmö', 'Malmö IP', 15220000::bigint, 12, -0.04154::numeric, 'reinstated', 'leased', 'City of Malmö', 'company (FC Rosengård Elitfotboll AB)', 'independent; 49% held by Crux Football (Jan 2026)', 38924::numeric, 38924::numeric, -2122::numeric, 118::numeric,
      '{"s":2026,"played":26,"w":6,"d":6,"l":14,"gf":24,"ga":33,"pts":24,"rank":12,"po":"Relegation playoff; reinstated for 2027"}'::jsonb, '4x 2025 women''s revenue converted from SEK to USD', 'Finished 12th; reinstated by SvFF on 26 Nov 2026.'),
    ('IFE', 'IF Elfsborg', 'Borås', 'Borås', 'Borås Arena', 1780000::bigint, null::int, 0::numeric, 'promoted', 'owned', 'Borås Arena AB (100% IF Elfsborg)', 'association', 'same club', null::numeric, null::numeric, null::numeric, 182500::numeric,
      null::jsonb, '10% of reported club equity converted from SEK to USD', 'Elitettan 2026 champions. Club-wide revenue was reported as "~250,000+" tkr and left blank in the source.'),
    ('IFKG', 'IFK Göteborg', 'Gothenburg', 'Gothenburg', 'Valhalla IP (Gamla Ullevi for major derbies)', 8350000::bigint, null::int, 0::numeric, 'promoted', 'leased', 'Higab (City of Gothenburg)', 'association', 'same club', 213500::numeric, null::numeric, null::numeric, 61400::numeric,
      null::jsonb, '4x a 10% share of 2025 club revenue converted from SEK to USD', 'Elitettan 2026 runners-up.')
),
prepared_clubs as (
  select
    id, name, display_name, city, stadium, valuation_usd, final_rank, position_adj,
    status_2027, season_2026,
    jsonb_build_object(
      'status2027', status_2027,
      'stadiumStatus', stadium_status,
      'stadiumOwner', stadium_owner,
      'ownershipStructure', ownership_structure,
      'menClubLink', men_club_link,
      'financials2025Tkr', jsonb_build_object(
        'clubRevenue', club_revenue_2025_tkr,
        'womensRevenue', womens_revenue_2025_tkr,
        'womensResult', womens_result_2025_tkr,
        'clubEquity', club_equity_2025_tkr
      ),
      'seasons', case when season_2026 is null then '[]'::jsonb else jsonb_build_array(season_2026) end,
      'valuationMethod', valuation_method,
      'valuationUsdPerSek', 0.097761,
      'source', 'Supplied by project owner',
      'asOfDate', '2026-11-29',
      'notes', notes
    ) as data
  from swedish_clubs
)
insert into public.clubs (
  id, league_id, name, display_name, city, stadium, capacity, founded, first_season,
  valuation_usd, valuation_source, valuation_confidence, float_shares, initial_price,
  anchor_price, final_rank, season_label, position_adj, data
)
select
  id, 'DAMALLSVENSKAN', name, display_name, city, stadium, null, null, null,
  valuation_usd, 'FutbolX valuation', 'High', 1000000,
  valuation_usd::numeric / 1000000,
  round((valuation_usd::numeric / 1000000) * (1 + position_adj), 6),
  final_rank, case when final_rank is null then '2027' else '2026' end,
  position_adj, data
from prepared_clubs;

insert into public.price_ticks (club_id, price, source)
select id, initial_price, 'seed'
from public.clubs
where league_id = 'DAMALLSVENSKAN';
