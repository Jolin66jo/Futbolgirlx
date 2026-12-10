# FutbolX database (Supabase)

Supabase migrations are applied in timestamp order; see [supabase/README.md](supabase/README.md) for the current migration sequence and pricing rules. Migrations and SQL tests have been run locally; this work has not changed the hosted Supabase project.

## Run locally (Codespaces needs Docker)
```
npx supabase init          # only if there is no supabase/ config yet; keep these files
npx supabase start
npx supabase db reset      # applies migrations and seed.sql
psql "$(npx supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '\"')" -f supabase/tests/smoke.sql
```
Every check line should show the expected value, and each `ok, ... blocked` notice should appear. Any `FAIL` is a bug.

## Pricing rules
- Starting price = club valuation / 10,000,000 shares (`initial_price`), rounded to six decimal places.
- Base anchor = starting price x (1 + position adjustment), based on the **final 2026 regular-season rank**: rank 1 gives +6% and last place gives -6%, linear in between (scaled to the league's `club_count`). The long-run anchor is `base_anchor x (1 + shares_held / club_depth(club))`, bounded between 0.5x and 2x the starting price. **Playoff results do not affect price.**
- Every tick: small random noise plus a pull toward the anchor. Price and anchor stay between 0.5x and 2x the starting price.
- Orders: buys fill at the ask, sells at the bid (0.2% total spread), and instant price impact is `min(impact_cap, shares / club_depth(club))`, capped at 5%. `club_depth = greatest(1, supply_depth_value / initial_price)` and `supply_depth_value` is 100,000 FXD. Thus the same FXD value moves every club by the same percentage; the long-run anchor is recalculated from total shares held, not directly from trade impact. The old `supply_depth` row remains unused for compatibility.
- All numbers live in `market_config`; change them there, not in code.

## Tickers and leagues
- A club's `id` is its ticker (2 to 5 capital letters or digits). Tickers are unique across all leagues and never change. The UI shows the ticker first and the city or club name as a label.
- Each club belongs to a league (`leagues` table). To add the WSL: insert a league row, then its clubs with new unique tickers, then seed their prices. Seasons are text (`'2026'` or `'2026-27'`) because some leagues span two calendar years.

## Security model
- Users can only read their own wallet, holdings, trades and ledger. Nobody can write those tables directly; trades go through `execute_trade()`.
- The latest migration requires a confirmed email before `execute_trade()` writes any trade data. Guests can browse and compare clubs across leagues, but cannot trade or keep a guest wallet.
- GitHub sign-in is available through Supabase Auth. The owner must configure its OAuth provider and redirect URLs in Supabase/GitHub; provider secrets stay in Supabase and never go in the app.
- `tick_prices()` and `prune_price_ticks()` run only as `service_role` (the scheduled job).
- `wallet_reconciliation` must always show `difference = 0`.

## Next
1. Enable `pg_cron` and schedule `tick_prices()` (commands at the bottom of the trading migration).
2. Connect the front end: `@supabase/supabase-js` with the **anon** key only; call `supabase.rpc('execute_trade', {...})`.
3. Subscribe to `price_ticks` with Supabase Realtime for live prices.
