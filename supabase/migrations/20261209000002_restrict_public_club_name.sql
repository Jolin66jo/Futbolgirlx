revoke select on table public.clubs from public, anon, authenticated;

grant select (
  id,
  league_id,
  display_name,
  city,
  stadium,
  capacity,
  founded,
  first_season,
  valuation_usd,
  valuation_source,
  float_shares,
  initial_price,
  anchor_price,
  final_rank,
  shares_held,
  base_anchor_price
) on table public.clubs to anon, authenticated;
