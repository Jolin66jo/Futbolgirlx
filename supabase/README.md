# Futfex database (Supabase)

Migrations are applied in timestamp order. `seed.sql` loads the NWSL; league migrations add the other markets; `20261203000002_share_count_and_float_cap.sql` standardizes every club to 10,000,000 shares and caps buys at the remaining float; `20261203000003_value_based_supply_depth.sql` makes depth value-based; `20261209000001_require_verified_trade_accounts.sql` requires a confirmed email for trades; `20261209000003_price_trigger_orders.sql` adds tick-executed price orders; `20261209000004_feature_interest_counts.sql` records anonymous aggregate interest in named upcoming store features; and `20261210000001_admin_dashboard.sql` adds an Auth app-metadata-gated aggregate dashboard RPC. The “Notify Me” action only records interest; it does not subscribe users to notifications. Dashboard access requires the owner to assign `app_metadata.role = "admin"` to the account in Supabase Auth; the application does not grant this role. Run `npx supabase db reset` after migration changes. The concurrency SQL files require the fixture setup in `tests/run_concurrency_test.sh`; run that script separately.

## Run locally (Codespaces needs Docker)
```
npx supabase init          # only if there is no supabase/ config yet; keep these files
npx supabase start
npx supabase db reset      # applies migrations and seed.sql
psql "$(npx supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '\"')" -f supabase/tests/smoke.sql
```
Every check line should show the expected value, and each `ok, ... blocked` notice should appear. Any `FAIL` is a bug.

## Pricing rules
- Starting price = club valuation / 10,000,000 (`initial_price`), rounded to six decimal places. The base anchor is the starting price adjusted by final 2026 regular-season rank: first place +6%, last place -6%, linear in between and scaled to the league's `club_count`. **Playoff results do not affect price.**
- Each club's long-run anchor is `base_anchor_price x (1 + shares_held / club_depth(club))`, bounded between 0.5x and 2x the starting price. `club_depth(club) = greatest(1, supply_depth_value / initial_price)`, where `supply_depth_value` is 100,000 FXD. One depth of shares held has an initial value of 100,000 FXD and raises the uncapped long-run level by 100%.
- Every tick applies small random noise plus a pull toward the anchor; price and anchor stay between 0.5x and 2x the starting price.
- Orders fill at the ask or bid (0.2% total spread). Instant price impact is `min(impact_cap, qty / club_depth(club))`, capped at 5%. It is equivalent to comparing the order's initial value (`qty x initial_price`) with the 100,000 FXD depth. The long-run anchor is recalculated from total shares held; trade impact itself does not directly adjust the anchor.
- `supply_depth_value`, `max_order_qty`, and the other pricing coefficients stay global in `market_config`. The old `supply_depth` row remains only as an unused legacy setting.
- Price orders are checked after each regular market tick. A limit buy fills only when the ask is at or below its target; a limit sell only when the bid is at or above its target. A stop-loss sell activates when the market price reaches or falls below its stop and executes at the next available bid, which may be lower. Open buy orders reserve enough wallet balance for their target; open sell orders reserve shares. Orders that cannot execute are marked failed with a reason; users can cancel open orders.

## Share counts and float
- Every seeded league uses 10,000,000 shares per club; `initial_price` is valuation divided by that float.
- `shares_held` is reconciled to the sum of user holdings. A buy cannot exceed `float_shares - shares_held`; otherwise `execute_trade()` refuses with `not enough shares available` and does not change the wallet, holdings, trade history, ledger, or price.

## Tickers, leagues, and valuation provenance
- A club's `id` is its ticker (2 to 5 capital letters or digits). Tickers are unique across all leagues and never change. The UI shows the ticker first and the city or club name as a label.
- Each club belongs to a league (`leagues` table). A club's valuation label is `Forbes 2026` for published figures or `Futfex valuation` otherwise; the app does not load or display confidence grades.
- To add another league, insert a league row, its uniquely ticked clubs, and their initial price ticks. Seasons are text (`'2026'` or `'2026-27'`) because some leagues span two calendar years.

## Security model
- Users can only read their own wallet, holdings, trades and ledger. Nobody can write those tables directly; trades go through `execute_trade()`.
- Users can read only their own `price_orders`; order creation/cancellation goes through `create_price_order()` and `cancel_price_order()`. Price-order execution is triggered by market ticks and uses the same server-side trading ledger and holdings updates as market trades.
- `execute_trade()` checks `auth.users.email_confirmed_at`; the shared-market UI also blocks trading until email confirmation. Guests can browse the market without a persistent guest wallet.
- GitHub OAuth redirects back to the app's current origin. The owner must enable GitHub under Supabase Auth providers, configure the GitHub OAuth app callback URL shown by Supabase, and add the production app origin to Supabase's redirect allow list. Keep the GitHub client secret in Supabase, never in the app.
- `tick_prices()` and `prune_price_ticks()` run only as `service_role` (the scheduled job).
- `wallet_reconciliation` must always show `difference = 0`.

## Next
1. Apply the tested migrations to the hosted project only when the owner is ready; hosted Supabase was not changed by this work.
2. Deploy the updated front end after the hosted migration is applied.