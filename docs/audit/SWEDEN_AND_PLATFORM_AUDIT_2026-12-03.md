# Sweden and Platform Audit

Audit date: 2026-12-03

Scope: local repository and local Supabase stack only. The hosted Supabase project was not read or changed.

## 2026-12-04 owner-valuation update

This audit's database tables and findings are a snapshot of 2026-12-03. The
owner-supplied USD valuations now supersede the WSL and Damallsvenskan amounts
and prices shown below. The source CSVs and
[`20261204000001_owner_valuations.sql`](../../supabase/migrations/20261204000001_owner_valuations.sql)
contain the current inputs; both leagues use 10,000,000 shares and seed a price
tick at the rank-adjusted anchor. WSL tickers are updated by
[`20261204000003_rename_wsl_tickers.sql`](../../supabase/migrations/20261204000003_rename_wsl_tickers.sql).

| League | Ticker | Owner valuation (USD) |
|---|---|---:|
| WSL | CHEL | 500,000,000 |
| WSL | ARS | 480,000,000 |
| WSL | MANB | 450,000,000 |
| WSL | MANR | 440,000,000 |
| WSL | TOT | 340,000,000 |
| WSL | LIV | 300,000,000 |
| WSL | AST | 290,000,000 |
| WSL | EVE | 270,000,000 |
| WSL | WHM | 250,000,000 |
| WSL | BRTN | 240,000,000 |
| WSL | BIRM | 200,000,000 |
| WSL | CRYS | 190,000,000 |
| WSL | LCL | 180,000,000 |
| WSL | CHAR | 170,000,000 |
| Damallsvenskan | HIS | 35,000,000 |
| Damallsvenskan | HAM | 33,000,000 |
| Damallsvenskan | MAL | 30,000,000 |
| Damallsvenskan | ROS | 28,000,000 |
| Damallsvenskan | SOL | 24,000,000 |
| Damallsvenskan | DJU | 22,000,000 |
| Damallsvenskan | KRI | 22,000,000 |
| Damallsvenskan | GOT | 20,000,000 |
| Damallsvenskan | PIT | 19,000,000 |
| Damallsvenskan | VIT | 18,000,000 |
| Damallsvenskan | BRO | 17,000,000 |
| Damallsvenskan | BRS | 15,000,000 |
| Damallsvenskan | ESK | 14,000,000 |
| Damallsvenskan | NOR | 13,000,000 |

## Summary

| # | Check | Status | One-line reason |
|---|---|---|---|
| 1 | Recent commits and topics | PASS | Listed the current last 25 commits and grouped them below. |
| 2 | Swedish/WSL file inventory | PASS | Inventory includes Swedish source, data, migration, seed and tests; WSL files remain but are excluded from app data. |
| 3 | Migration inventory | PASS | All six migrations are listed in order with their league/club/pricing effects. |
| 4 | `npx supabase db reset` | PASS | All six migrations and `supabase/seed.sql` applied without error. |
| 5 | SQL tests and concurrency runner | PARTIAL | All SQL files and concurrency runner passed on reruns; `supply_pricing.sql` failed once on a random tick-tolerance assertion, then passed three reset/retries. |
| 6 | typecheck, lint, test, build, check:names | PASS | Typecheck/build/default name scan passed; lint had one warning; 13 files and 71 tests passed. |
| 7 | Swedish club buy/sell and tick rollback | PASS | Buying/selling all 10 HIF shares restored anchor/shares; ledger difference `0.0000`; one tick was added for all 30 clubs; rolled back. |
| 8 | Complete local database club table | PARTIAL | Table covers all 30 seeded NWSL/Swedish clubs; WSL is intentionally hidden and remains absent from DB. |
| 9 | League/ticker/rank completeness | PARTIAL | Both seeded league counts match and all tickers are valid/unique; WSL has no DB seed and Swedish tickers mostly abbreviate club names. |
| 10 | Price consistency | PASS | NWSL is 10m shares, Damallsvenskan is 1m; all 30 database initial prices equal valuation/float shares and every initial price is two-decimal-readable. |
| 11 | CSV/JSON data completeness | PARTIAL | Row/null counts are recorded; NWSL and Swedish IDs match seed; WSL IDs do not because WSL has no DB seed. |
| 12 | Swedish characters | PARTIAL | CSV and DB preserve å/ä/ö; current render assertions do not explicitly check an accented character in DOM text. |
| 13 | Brand and rendering | FAIL | Futfex appears in app source; tagline is only in `index.html` metadata and is not verified on every screen. Visuals were not judged. |
| 14 | Official-name scanners/build output | FAIL | Default scanner passes across 44 club names; strict scan finds 329 hits. Built JS contains all 16 NWSL names and 14 Swedish names plus 14 stadium names; WSL terms were absent. |
| 15 | Valuation grades | PASS | No valuation confidence/High/Low grade was found in visible source label logic. Database provenance/grade fields remain, but no UI label was found. |
| 16 | League switching and screen isolation | PARTIAL | Tests cover NWSL and Sweden, and the switcher derives available leagues from club data; WSL is excluded. No phone-browser end-to-end check was done. |
| 17 | Glossary/copy | PASS | Glossary/how-to copy matches valuation, rank, holdings, impact and spread; WSL is now hidden while About calls it upcoming. |
| 18 | RLS and append-only/security | FAIL | RLS is enabled and functions/triggers are protected, but authenticated has SELECT grants on wallets, holdings, trades, ledger and profiles, contrary to the checklist’s no-grants requirement. |
| 19 | Secrets and `.env` | PASS | `.env` is ignored/untracked and was not read; value-pattern scans found no matches in tracked worktree files or branch history. |
| 20 | Cron schedules | PARTIAL | Five schedules are now documented in manual ops SQL and order rollup before prune; pg_cron is absent locally, so jobs are not active/verified. |
| 21 | Hosted database verification | NOT CHECKED | Hosted Supabase was intentionally not accessed or changed; a read-only SQL block is provided below. |

## Part A: What exists

### 1. Last 25 commits by topic

Commands:
```text
git log --oneline -25
git log --oneline -25 --name-status
```

Real output excerpt:
```text
15a6212 Document Supabase cron schedules
166ab84 Hide unseeded WSL clubs from app
6a1481f Scan official names across league sources
ea46576 Add platform and Swedish league audit report
1e936c5 Raise WSL valuation prices
b578a26 Add WSL roster data
de6aee8 Add Damallsvenskan market
```

Grouped by topic:

| Group | Commits |
|---|---|
| Current audit fixes | `15a6212 Document Supabase cron schedules`, `166ab84 Hide unseeded WSL clubs from app`, `6a1481f Scan official names across league sources`, `ea46576 Add platform and Swedish league audit report` |
| Swedish league | `de6aee8 Add Damallsvenskan market` |
| WSL/valuation | `1e936c5 Raise WSL valuation prices`, `b578a26 Add WSL roster data` |
| Rebrand/ticker cleanup | `1cad320 Rename club tickers and rebrand to Futfex` |
| Deployment config | `4138200 Add wrangler config`, `ba41904 new` |
| Security/append-only | `adb7520 Test append-only protection on trades and ledger` |
| Glossary/help/UI | `f3930cd Add advanced glossary and InfoTips`, `4bf5525 Explain demand-driven market pricing` |
| Advanced trading and UI | `a9bfd0b Add advanced club and portfolio details`, `3eaba7c Add advanced trade sizing and preview`, `94038f5 Add simple and advanced UI modes`, `0ec50f4 Add accessible share quantity stepper to trade sheet`, `2529a1a Add optimistic watchlist stars to club cards` |
| Portfolio/chart/history | `8647e12 Add profile portfolio performance activity and settings screen`, `9825003 Build club price chart ranges and history states`, `c2eb0af Add typed history portfolio trade and watchlist data APIs`, `3245acc Add price history and portfolio snapshot database support` |
| Supply/Supabase trading | `4bf5525 Explain demand-driven market pricing`, `2dbefb0 Use supply pricing in app market`, `f7817ca Add supply-driven club pricing`, `366092f Test Supabase trading and market integration`, `e794a21 Load private Supabase portfolios`, `cc36423 Execute club trades through Supabase RPC` |
| Tests/chart cleanup | `af1863c Add chart profile loading empty and error tests`, `b827830 Clean up profile chart test DOM between cases` |

Full list:
```text
15a6212 Document Supabase cron schedules
166ab84 Hide unseeded WSL clubs from app
6a1481f Scan official names across league sources
ea46576 Add platform and Swedish league audit report
1e936c5 Raise WSL valuation prices
b578a26 Add WSL roster data
de6aee8 Add Damallsvenskan market
1cad320 Rename club tickers and rebrand to Futfex
ba41904 new
4138200 Add wrangler config
adb7520 Test append-only protection on trades and ledger
f3930cd Add advanced glossary and InfoTips
a9bfd0b Add advanced club and portfolio details
3eaba7c Add advanced trade sizing and preview
94038f5 Add simple and advanced UI modes
4bf5525 Explain demand-driven market pricing
2dbefb0 Use supply pricing in app market
f7817ca Add supply-driven club pricing
0ec50f4 Add accessible share quantity stepper to trade sheet
b827830 Clean up profile chart test DOM between cases
af1863c Add chart profile loading empty and error tests
2529a1a Add optimistic watchlist stars to club cards
8647e12 Add profile portfolio performance activity and settings screen
9825003 Build club price chart ranges and history states
c2eb0af Add typed history portfolio trade and watchlist data APIs
```

### 2. Swedish league file inventory

| File | Type | Purpose/status |
|---|---|---|
| `data/clubs_se_2027.csv` | CSV | 14 Swedish 2027 club records; complete tickers/stadium/status/finances/valuation columns; 3 club-revenue and 2 women-revenue/women-result nulls, 7 notes nulls. |
| `data/standings_se_2026.csv` | CSV | 14-row 2026 standings source; outcome is null for 8 of 14 clubs. IFE/IFKG appear as promoted in the 2027 club file and are not in this 2026 standings source. |
| `src/data/damallsvenskanData.ts` | Source | Builds 14 Swedish mock clubs at 1m shares; included in app mock data. |
| `src/data/damallsvenskanData.test.ts` | Test | Confirms 14 clubs, 1m shares, ranked vs promoted anchors. Passes. |
| `supabase/migrations/20261202000002_damallsvenskan_market.sql` | Migration | Creates/updates Swedish league and 14 seeded rows, sets 1m float shares, computes initial/anchor prices and initial seed ticks. |
| `supabase/tests/damallsvenskan_market.sql` | SQL test | Checks migration behavior and WSL/Swedish market state. Passes directly with `psql`. |
| `src/screens/ClubNameRender.test.tsx` | Test | Tests Swedish standings/market/detail and provenance label. Passes. |
| `src/state/AppContext.test.tsx` | Test | Tests Swedish mock clubs and cross-league holdings. Passes. |
| `src/data/futbolx_data.json` | JSON | NWSL source data adapted alongside the Swedish league; not a Swedish data source. |
| `src/data/nwslData.ts` | Source | Adapts NWSL records, floats and pricing for the same multi-league model. |
| `src/data/mockData.ts` | Source | Registers NWSL and Damallsvenskan mock clubs; WSL is now excluded. |
| `src/data/supabase.ts` | Source | Maps local Supabase club/league rows and mock defaults. |
| `src/types.ts` | Source | Adds/uses league ID and shared club data types. |
| `src/screens/LeagueHomeScreen.tsx` | Source | League switcher and standings/market rendering. |
| `src/screens/HowToUseScreen.tsx` | Copy | Says NWSL and Damallsvenskan are available now. |
| `src/screens/ChooseLeagueScreen.tsx` | Source | League selection UI. |
| `src/screens/ClubDetailScreen.tsx` | Source | Swedish detail/stadium/valuation/provenance rendering. |
| `src/screens/LandingScreen.tsx` | Source | Renders only available league data returned by the data service. |
| `src/screens/CompareScreen.tsx` | Source | Supports cross-league club comparisons. |
| `src/screens/ValuationModal.tsx` | Source/copy | Displays valuation source/provenance guidance. |
| `src/data/glossary.ts` | Copy | Pricing/glossary rules. |
| `README.md` | Documentation | Swedish valuation and pricing documentation. |
| `supabase/README.md` | Documentation | Documents local database setup and market data. |
| `supabase/seed.sql` | Seed | Supplies base database seed records; the Swedish migration adds the Swedish rows. |
| `supabase/migrations/20261202000001_rename_tickers.sql` | Migration | Renames legacy NWSL IDs AC/GTH to LA/NYNJ. |
| `src/screens/AboutScreen.tsx` | Copy | Product and supported/upcoming league description. |
| `src/screens/HowToUseScreen.test.tsx` | Test | Checks help/glossary copy. |
| `src/state/SupabaseIntegration.test.tsx` | Test | Tests integration with Supabase-backed club data. |

WSL files remain in the repository but are not imported into mock UI data:

| File | Type | Purpose/status |
|---|---|---|
| `data/clubs_wsl_2027.csv` | CSV | 14 WSL club records, but `valuation_usd` is null for 10 of 14 and `valuation_method` for 2. |
| `src/data/wslData.ts` | Source | Holds 14 WSL records and local price calculations; no longer imported into the UI/data-service bundle. |
| `src/data/wslData.test.ts` | Test | Tests WSL source calculations; the data is not activated in mock app state. |
| `src/data/mockData.ts` | Source | Filters available leagues by existing mock club records; no WSL clubs are included. |
| `src/data/index.ts` | Source | No longer exports the WSL clubs into UI consumers. |
| `src/data/mockData.test.ts` | Test | Confirms listed leagues have club data and WSL is absent. |
| `src/state/AppContext.tsx` | Source | Drops persisted clubs for leagues with no currently available club records. |
| `src/state/AppContext.test.tsx` | Test | Confirms cached WSL clubs are not restored into UI state. |
| `src/screens/ClubNameRender.test.tsx` | Test | Confirms the home page lists NWSL and Damallsvenskan, not WSL. |
| `supabase/seed.sql` | Seed | No WSL league/club rows are seeded. |

Looks unfinished or duplicated/unused:

- WSL has a CSV and TypeScript data/test files but no Supabase migration/seed rows. The recent UI fix now hides it; the WSL source module is unused by app code.
- Swedish standings and club CSVs use overlapping club/name sources; the standings file includes 14 2026 clubs including Växjö/IK Uppsala, while the 2027 club file replaces some promoted clubs and uses tickers. This is intentional if the 2026-to-2027 replacement is complete, but it was not independently corroborated.
- `valuation_confidence` is left in the schema/seed for NWSL and Damallsvenskan, but the UI was searched and no grade label was found.
- WSL remains as a local CSV/mock data source even though the app currently exposes no WSL market.

### 3. Migration list and pricing effects

Command: `find supabase/migrations -maxdepth 1 -type f -printf '%f\n' | sort`

All migrations:

| Migration | League/club/ticker | Share/position/pricing/tick effects |
|---|---|---|
| `20261122000001_schema.sql` | Creates leagues, clubs, profiles, wallets, holdings, trades, ledger and tick tables. | Creates `float_shares`, `initial_price`, `anchor_price`, `position_adj`, `price_ticks`, latest-price view and NWSL seed values. |
| `20261122000002_trading.sql` | Adds atomic trade execution by club ticker. | Creates `execute_trade`, `tick_prices`, and `prune_price_ticks`; adds tick functions and append-only trade/ledger protections. |
| `20261129000001_history.sql` | Adds club-ID FK history tables. | Adds daily candles, portfolio snapshots, rollup/snapshot/prune functions and `price_history`. |
| `20261201000001_supply_pricing.sql` | Adds/updates every club via holdings. | Adds `shares_held` and generated `base_anchor_price`, supply-depth anchor trigger, trade instant impact and 5% impact cap. |
| `20261202000001_rename_tickers.sql` | Renames `AC` to `LA` and `GTH` to `NYNJ` with FK cascade. | No direct share/price changes, but updates all referencing rows/tickers. |
| `20261202000002_damallsvenskan_market.sql` | Inserts Damallsvenskan league and 14 clubs; sets NWSL floats to 10m. | Adds 1m Swedish float shares, initial/anchor/position-adjusted values and 14 seed ticks. |

## Part B: Does it work

### 4. Local reset

Command and tail:
```text
npx supabase db reset
```

Real tail:
```text
Applying migration 20261122000001_schema.sql...
Applying migration 20261122000002_trading.sql...
Applying migration 20261129000001_history.sql...
Applying migration 20261201000001_supply_pricing.sql...
Applying migration 20261202000001_rename_tickers.sql...
Applying migration 20261202000002_damallsvenskan_market.sql...
Seeding data from supabase/seed.sql...
Restarting containers...
Finished supabase db reset on branch main.
```

PASS: reset recreated the database, applied every migration, and seeded.

### 5. Supabase tests

Files run directly in the local database with `docker exec ... psql ... -f`; the concurrency runner runs its paired SQL sessions:

| File | Result | Key output |
|---|---|---|
| `supabase/tests/damallsvenskan_market.sql` | PASS | Exit 0; `DO` completed with no error. |
| `supabase/tests/history_and_snapshots.sql` | PASS | `snapshot idempotent within hour | 0`; `snapshot net worth formula | 0`; append-only rollup/snapshot/prune notices. |
| `supabase/tests/security_and_concurrency.sql` | PASS | `tick rows per club (expect 1) | 0`; `tick price bounds violations (expect 0) | 0`; `ROLLBACK`. |
| `supabase/tests/smoke.sql` | PASS | holding 6; reconciliation difference `0.0000`; oversell/insufficient-cash/direct-wallet/tick blockers emitted. |
| `supabase/tests/supply_pricing.sql` | PARTIAL (flaky) | Failed once with `FAIL: tick prices outside anchor tolerance or price bounds`; after three local resets, passed all three retries and rolled back. |
| `supabase/tests/concurrency_a.sql`/`concurrency_b.sql` | PASS | Runner used both sessions: 0 deadlock errors. |

Concurrency runner command and real output:
```text
bash supabase/tests/run_concurrency_test.sh
=== deadlock check ===
deadlock errors: 0
wallet reconciliation differences (expect 0) | 0
trade count (expect 400) | 400
A holding qty | 200
B holding qty | 200
shares_held reconciliation after 400 concurrent buys (expect 0) | 0
```

The concurrency runner and SQL scripts used the local PostgreSQL container; no hosted database was contacted. `supply_pricing.sql` has a random tick loop and demonstrated one transient failure followed by three passes, so its status is not reported as unconditionally stable.

### 6. Application checks

| Command | Result | Evidence |
|---|---|---|
| `npm run typecheck` | PASS | Exit 0, no diagnostics. |
| `npm run lint` | PASS with warning | Exit 0; 1 warning: Fast refresh in `src/state/AppContext.tsx:630`; 0 errors. |
| `npm test` | PASS | 13 test files passed; 71 tests passed. |
| `npm run build` | PASS | 1579 modules transformed; production bundle built. |
| `npm run check:names` | PASS | `OK: none of 44 official names found in src/components, src/screens, src/App.tsx, index.html`. |
| `python3 scripts/test_check_no_official_names.py` | PASS | `Ran 1 test ... OK`; test includes NWSL, Swedish and WSL names. |
| `npm run check:names -- --strict` | FAIL | `FAIL: 329 official name(s) found`; strict mode scans source data and built output as well as UI. |

Build excerpt:
```text
✓ 1578 modules transformed.
✓ built in 15.75s
```

Test excerpt:
```text
Test Files  13 passed (13)
Tests       71 passed (71)
```

### 7. Swedish club trade

The rollback test used HIF, buying and then selling all 10 shares:

```text
id | anchor_price | shares_held
before | HIF | anchor 13.281733 | shares_held 0
buy 10 | HIF | anchor 13.308296 | shares_held 10
sell 10 | HIF | anchor 13.281733 | shares_held 0
wallet reconciliation difference | 0.0000
ticks_before | 32
ticks_after | 62
```

After `tick_prices()`:

```text
DAMALLSVENSKAN | 14 clubs | 14 clubs_with_tick
NWSL           | 16 clubs | 16 clubs_with_tick
```

The entire transaction was rolled back. The local stack was subsequently reset.
Cash after the round trip was `$9999.9998`; the `0.0002` difference from the `$10000` starting balance is consistent with four-decimal trade-total rounding and spread. Both trades and corresponding ledger entries reconciled.

## Part C: Data completeness

### 8. Full local database club table

Query evidence: local reset followed by `clubs` joined to `latest_prices`. The database `display_name` values are the intended city labels, not official club names. `-` means no noted exception.

| League | Ticker | Display name (city) | Valuation USD | Source | Float | Initial | Anchor | Base anchor | Rank | Position adj | Capacity | Stadium | Shares held | Latest | Flags |
|---|---|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---|
| DAMALLSVENSKAN | BKH | Gothenburg | 17020000 | FutbolX valuation | 1000000 | 17.020000 | 18.041200 | 18.041200 | 1 | 0.06000 | NULL | yes | 0 | 17.020000 | Capacity null |
| DAMALLSVENSKAN | PIF | Piteå | 6850000 | FutbolX valuation | 1000000 | 6.850000 | 6.691902 | 6.691902 | 10 | -0.02308 | NULL | yes | 0 | 6.850000 | Capacity null |
| DAMALLSVENSKAN | IFKN | Norrköping | 1660000 | FutbolX valuation | 1000000 | 1.660000 | 1.606365 | 1.606365 | 11 | -0.03231 | NULL | yes | 0 | 1.660000 | Capacity null |
| DAMALLSVENSKAN | FCR | Malmö | 15220000 | FutbolX valuation | 1000000 | 15.220000 | 14.587761 | 14.587761 | 12 | -0.04154 | NULL | yes | 0 | 15.220000 | Capacity null |
| DAMALLSVENSKAN | HIF | Stockholm | 12640000 | FutbolX valuation | 1000000 | 12.640000 | 13.281733 | 13.281733 | 2 | 0.05077 | NULL | yes | 0 | 12.640000 | Capacity null |
| DAMALLSVENSKAN | MFF | Malmö | 2190000 | FutbolX valuation | 1000000 | 2.190000 | 2.280973 | 2.280973 | 3 | 0.04154 | NULL | yes | 0 | 2.190000 | Capacity null |
| DAMALLSVENSKAN | AIK | Solna | 960000 | FutbolX valuation | 1000000 | 0.960000 | 0.991018 | 0.991018 | 4 | 0.03231 | NULL | yes | 0 | 0.960000 | Capacity null |
| DAMALLSVENSKAN | KDF | Kristianstad | 5630000 | FutbolX valuation | 1000000 | 5.630000 | 5.759940 | 5.759940 | 5 | 0.02308 | NULL | yes | 0 | 5.630000 | Capacity null |
| DAMALLSVENSKAN | VIT | Vittsjö | 4670000 | FutbolX valuation | 1000000 | 4.670000 | 4.734680 | 4.734680 | 6 | 0.01385 | NULL | yes | 0 | 4.670000 | Capacity null |
| DAMALLSVENSKAN | BPK | Stockholm | 1720000 | FutbolX valuation | 1000000 | 1.720000 | 1.727946 | 1.727946 | 7 | 0.00462 | NULL | yes | 0 | 1.720000 | Capacity null |
| DAMALLSVENSKAN | DIF | Stockholm | 3660000 | FutbolX valuation | 1000000 | 3.660000 | 3.643091 | 3.643091 | 8 | -0.00462 | NULL | yes | 0 | 3.660000 | Capacity null |
| DAMALLSVENSKAN | ESK | Eskilstuna | 3150000 | FutbolX valuation | 1000000 | 3.150000 | 3.106373 | 3.106373 | 9 | -0.01385 | NULL | yes | 0 | 3.150000 | Capacity null |
| DAMALLSVENSKAN | IFE | Borås | 1780000 | FutbolX valuation | 1000000 | 1.780000 | 1.780000 | 1.780000 | NULL | 0.00000 | NULL | yes | 0 | 1.780000 | Promoted/null rank; capacity null |
| DAMALLSVENSKAN | IFKG | Gothenburg | 8350000 | FutbolX valuation | 1000000 | 8.350000 | 8.350000 | 8.350000 | NULL | 0.00000 | NULL | yes | 0 | 8.350000 | Promoted/null rank; capacity null |
| NWSL | LA | Los Angeles | 340000000 | Forbes 2026 | 10000000 | 34.000000 | 34.952000 | 34.952000 | 5 | 0.02800 | 22000 | yes | 0 | 34.000000 | - |
| NWSL | BAY | Bay Area | 230000000 | Forbes 2026 | 10000000 | 23.000000 | 21.988000 | 21.988000 | 14 | -0.04400 | 18000 | yes | 0 | 23.000000 | - |
| NWSL | BOS | Boston | 130000000 | FutbolX valuation | 10000000 | 13.000000 | 12.532000 | 12.532000 | 13 | -0.03600 | 20000 | yes | 0 | 13.000000 | - |
| NWSL | CHI | Chicago | 144000000 | Forbes 2026 | 10000000 | 14.400000 | 13.536000 | 13.536000 | 16 | -0.06000 | 12023 | yes | 0 | 14.400000 | - |
| NWSL | DEN | Denver | 180000000 | FutbolX valuation | 10000000 | 18.000000 | 17.784000 | 17.784000 | 10 | -0.01200 | 12000 | yes | 0 | 18.000000 | - |
| NWSL | NYNJ | New York / New Jersey | 190000000 | Forbes 2026 | 10000000 | 19.000000 | 20.140000 | 20.140000 | 1 | 0.06000 | 25000 | yes | 0 | 19.000000 | - |
| NWSL | HOU | Houston | 146000000 | Forbes 2026 | 10000000 | 14.600000 | 14.191200 | 14.191200 | 12 | -0.02800 | 7000 | yes | 0 | 14.600000 | - |
| NWSL | KC | Kansas City | 325000000 | Forbes 2026 | 10000000 | 32.500000 | 33.670000 | 33.670000 | 4 | 0.03600 | 11500 | yes | 0 | 32.500000 | - |
| NWSL | NC | North Carolina | 155000000 | Forbes 2026 | 10000000 | 15.500000 | 15.438000 | 15.438000 | 9 | -0.00400 | 10000 | yes | 0 | 15.500000 | - |
| NWSL | ORL | Orlando | 150000000 | Forbes 2026 | 10000000 | 15.000000 | 14.700000 | 14.700000 | 11 | -0.02000 | 25500 | yes | 0 | 15.000000 | - |
| NWSL | POR | Portland | 205000000 | Forbes 2026 | 10000000 | 20.500000 | 20.910000 | 20.910000 | 6 | 0.02000 | 25218 | yes | 0 | 20.500000 | - |
| NWSL | LOU | Louisville | 140000000 | Forbes 2026 | 10000000 | 14.000000 | 13.272000 | 13.272000 | 15 | -0.05200 | 11700 | yes | 0 | 14.000000 | - |
| NWSL | SD | San Diego | 225000000 | Forbes 2026 | 10000000 | 22.500000 | 23.670000 | 23.670000 | 2 | 0.05200 | 35000 | yes | 0 | 22.500000 | - |
| NWSL | SEA | Seattle | 195000000 | Forbes 2026 | 10000000 | 19.500000 | 19.578000 | 19.578000 | 8 | 0.00400 | 10000 | yes | 0 | 19.500000 | - |
| NWSL | UTA | Utah | 142000000 | Forbes 2026 | 10000000 | 14.200000 | 14.370400 | 14.370400 | 7 | 0.01200 | 20213 | yes | 0 | 14.200000 | - |
| NWSL | WAS | Washington | 215000000 | Forbes 2026 | 10000000 | 21.500000 | 22.446000 | 22.446000 | 3 | 0.04400 | 20000 | yes | 0 | 21.500000 | - |

No values for the required NWSL/Swedish fields were missing except `clubs.capacity`, which is null for all 14 Swedish clubs. The two promoted Swedish clubs intentionally have null `final_rank` and zero `position_adj`. The database contains no WSL league or club rows.

### 9. League and ticker checks

- NWSL: league row `club_count=16`, `season_label=2026`, actual seeded club count `16`.
- Damallsvenskan: league row `club_count=14`, `season_label=2027`, actual seeded club count `14`.
- WSL: no `public.leagues` row and no `public.clubs` rows in the reset database.
- All 30 seeded tickers match `^[A-Z0-9]{2,5}$`.
- Unique across leagues: 30 distinct IDs, no global duplicates.
- Complete source ticker-to-club mapping (WSL rows are data-only and not active in the app):
  - **NWSL:** `LA—Angel City FC; BAY—Bay FC; BOS—Boston Legacy FC; CHI—Chicago Stars FC; DEN—Denver Summit FC; NYNJ—NJ/NY Gotham FC; HOU—Houston Dash; KC—Kansas City Current; NC—North Carolina Courage; ORL—Orlando Pride; POR—Portland Thorns FC; LOU—Racing Louisville FC; SD—San Diego Wave FC; SEA—Seattle Reign FC; UTA—Utah Royals; WAS—Washington Spirit.`
  - **Damallsvenskan:** `BKH—BK Häcken FF [club abbreviation]; HIF—Hammarby Fotboll [club abbreviation]; MFF—Malmö FF [club abbreviation]; AIK—AIK Fotboll [club abbreviation]; KDF—Kristianstads DFF [club abbreviation]; VIT—Vittsjö GIK [place]; BPK—IF Brommapojkarna [club abbreviation]; DIF—Djurgårdens IF [club abbreviation]; ESK—Eskilstuna United DFF [place]; PIF—Piteå IF DFF [club abbreviation]; IFKN—IFK Norrköping [club abbreviation]; FCR—FC Rosengård [club abbreviation]; IFE—IF Elfsborg [club abbreviation]; IFKG—IFK Göteborg [club abbreviation].`
  - **WSL source only (unseeded/hidden):** `FUL—Chelsea (Fulham); BRD—Manchester City (Bradford); BRM—London City Lionesses (Bromley); LEI—Manchester United (Leigh); LEY—Tottenham Hotspur (Leyton); HOL—Arsenal (Holloway); CRW—Brighton & Hove Albion (Crawley); AST—Aston Villa (Aston); DAG—West Ham United (Dagenham); SHL—Liverpool (St Helens); WAL—Everton (Walton); BOR—Birmingham City (Bordesley); SUT—Crystal Palace (Sutton); CHA—Charlton Athletic (Charlton).`
- Name-derived ticker flags: Swedish `BKH, HIF, MFF, AIK, KDF, BPK, DIF, PIF, IFKN, FCR, IFE, IFKG` abbreviate club names/initials rather than a standalone place name. The remaining NWSL, Swedish and WSL IDs are geographic names or abbreviations of their city/region. No ticker was changed.
- Position adjustment:
  - NWSL uses rank 1 `+0.06000` through rank 16 `-0.06000`, with 0.008 increments; it is scaled to 16 clubs.
  - Damallsvenskan ranks 1 through 12 use values from `+0.06000` to `-0.04154`, with IFE/IFKG null and `0.00000`; the 12 returning clubs are ranked and 2 promoted clubs intentionally have neutral anchors.
  - WSL source logic is not used by the app/database; its 14 records are hidden until seeded.
- Promoted clubs IFE and IFKG intentionally have null `final_rank` and neutral position adjustment `0.00000`, matching the test in `src/data/damallsvenskanData.test.ts:18-21`.

### 10. Price consistency

Real query:
```text
DAMALLSVENSKAN: 1000000 float_shares; min 0.960000; max 17.020000; 14/14 2dp-readable
NWSL:           10000000 float_shares; min 13.000000; max 34.000000; 16/16 2dp-readable
```

PASS:
- Every Damallsvenskan club: `initial_price = valuation_usd / 1,000,000`.
- Every NWSL club: `initial_price = valuation_usd / 10,000,000`.
- `float_shares` agrees with the seeded share count for every club.
- Latest price equals initial price after the clean reset.
- WSL mock: `SHARE_COUNT = 1,000,000` in `src/data/wslData.ts:4`; 14 sources are positive in mock tests. No WSL database share/float/price records exist to verify consistently.

Mismatch: none among the 30 local database clubs.

### 11. Data files

Command: Python CSV/JSON row/null scans plus SQL ticker comparison.

| File | Rows | Null counts | ID match |
|---|---:|---|---|
| `data/clubs_se_2027.csv` | 14 | club revenue 3; women revenue 2; women result 2; club equity 0; valuation 0; notes 7 | All 14 ticker IDs match seeded Damallsvenskan IDs |
| `data/standings_se_2026.csv` | 14 | outcome 8; all club/rank/performance columns 0 | Names/standings source; two promoted 2027 clubs are absent from this 2026 rank list |
| `data/clubs_wsl_2027.csv` | 14 | prior rank 3; prior points 3; revenue 3; wage 4; net result 5; valuation 10; valuation_method 2 | 14 WSL tickers do not match any local seeded ticker |
| `data/clubs_v2.csv` | 16 | no nulls | All 16 club IDs match NWSL seed |
| `data/market_brand_v2.csv` | 16 | no nulls | All 16 IDs match seed |
| `data/matches_v2.csv` | 40 | no nulls | Home club IDs match NWSL seed |
| `data/players_v2.csv` | 76 | no nulls | All IDs match NWSL seed |
| `data/stadium_commercial_v2.csv` | 16 | no nulls | All IDs match NWSL seed |
| `data/standings_v2.csv` | 48 | notes 33 | Club IDs match NWSL seed |
| `data/valuations_v2.csv` | 16 | published valuation/source 2; game estimate 14 | Club IDs match NWSL seed |
| `src/data/futbolx_data.json` | 16 | `game` 14, `instagram` 16, `tiktok` 16, `x` 16, `published` 2, `tvRank` 4, `capFull` 12 | NWSL JSON IDs match seed; JSON is not a Swedish or WSL seed |

AC/GTH search:
- No CSV row has ticker/club ID `AC` or `GTH`.
- `AC`/`GTH` are absent from seeded data and remain only in the ticker-rename migration, `AppContext.tsx`, and legacy ticker tests.

### 12. Swedish character preservation

Database query found:
```text
BK Häcken FF / Nordic Wellness Arena
Djurgårdens IF / Stockholms Stadion
FC Rosengård / Malmö IP
IF Elfsborg / Borås Arena
IFK Göteborg / Gothenburg
IFK Norrköping / Norrköpings Idrottspark
Malmö FF / Mobill Stadion
Piteå IF DFF / LF Arena
Vittsjö GIK / Vittsjö IP
```

PARTIAL: å, ä, ö survive in CSV-through-PostgreSQL text. The existing [Swedish detail render test](/workspaces/Futbolgirlx/src/screens/ClubNameRender.test.tsx:164) asserts `Hammarby IP`, but does not assert an accented rendered string or judge browser font/visual rendering.

## Part D: Product and brand

### 13. Brand

Brand name occurrences:

| Term | Evidence |
|---|---|
| `Futfex` | `src/config.ts:4`, `index.html:8-10`, `README.md:1`, `CONTEXT.md:1`, Landing/Splash/About/Disclaimer/BottomNav source. |
| `FutbolX` | Provenance label in `src/screens/ClubDetailScreen.tsx:229`, valuation modal, glossary tests, README. It is a valuation-source label, not the app brand. |
| `futbolgirlx` | No repository/source occurrence found. |
| `Futbolgirlx` | No repository/source occurrence found. |

Tagline appears only in `index.html` metadata/title (`Futfex — the female football exchange.` / `Futfex — Female Football Exchange`). It is not verified as visible UI copy.
```text
Futfex — the female football exchange.
Futfex — Female Football Exchange
```

The current 71-test suite includes screen/brand and Swedish-club rendering tests. No test establishes that the tagline renders on every screen. No browser visual screenshot or phone-browser check was performed.

Owner must check by eye:
- Futfex/wordmark on every main screen.
- Male/city/ticker labels and the absence of official club names.
- Tagline and Futfex footer.
- Dark/light contrast and mobile line wrapping.

### 14. Official names

Normal command:
```text
npm run check:names
```
Real excerpt: `OK: none of 44 official names found in src/components, src/screens, src/App.tsx, index.html`.

The default test [test_check_no_official_names.py](/workspaces/Futbolgirlx/scripts/test_check_no_official_names.py) confirms the default source list includes NWSL, Damallsvenskan and WSL names while scanning only the requested UI paths. Its test passed.

Strict command:
```text
npm run check:names -- --strict
```
Real excerpt: `FAIL: 329 official name(s) found`; strict mode intentionally scans data and build assets as well as UI.

The built-output check found all 16 NWSL club names and 28 checked Swedish club/stadium terms in the bundle; none of 28 checked WSL names/stadiums were found. WSL remains hidden. This demonstrates that source data can still be extracted from the built client; it is not evidence that the names are currently shown in UI. Scanner output:

```text
checked_official_terms=72
NWSL club-name hits=16
Swedish club/stadium hits=28
WSL club/stadium hits=0
```

Strict-mode’s 329 matches also include source data and test fixtures, as expected from its broader scope.

### 15. Valuation grades

Search command: `rg -n 'valuation_confidence|valuationConfidence|confidence|High|Low' src supabase/seed.sql supabase/migrations --glob '*.{ts,tsx,sql}'`.

Real evidence:
- `src/screens/ClubDetailScreen.tsx:321-322` contains `24h high/low`, which are chart statistics, not valuation grades.
- README states provenance labels are source labels, not confidence grades.
- Migration/seed may set `valuation_confidence='High'`, but no visible UI rendering of that field was found.
- `FutbolX valuation` and `Forbes 2026` remain provenance labels, as intended.

### 16. League switching

Evidence:
- [ClubNameRender.test.tsx](/workspaces/Futbolgirlx/src/screens/ClubNameRender.test.tsx:129) renders NWSL, WSL, Liga MX F, DAMALLSV, and seven other choices.
- `ClubNameRender.test.tsx:136-156` checks all 14 Damallsvenskan clubs in standings and market tabs.
- `ClubNameRender.test.tsx:164-178` checks the HIF detail, Hammarby IP, share price and valuation provenance.
- [AppContext.test.tsx](/workspaces/Futbolgirlx/src/state/AppContext.test.tsx:162) trades HIF and LA and verifies holdings across leagues.
- Mock `mockData.ts` filters clubs strictly by `leagueId`.

PARTIAL: WSL detail/standings/market pages exist in mock source, but no WSL Supabase league, club or trade rows exist, so this is not a local end-to-end seeded league.

### 17. Glossary and copy

Implemented rules and evidence:

| Rule | Implementation | Copy |
|---|---|---|
| Valuation | `valuationUsd / float_shares` starting price | Glossary valuation text |
| Final regular-season position | `position_adj` and `base_anchor_price` | `league_position` says playoffs do not count |
| Shares held | Holdings trigger updates `shares_held` and demand anchor | `demand` and `float` glossary |
| Price impact | Buy/sell impact capped at 5% per trade | `price_impact` glossary |
| Spread | Execute trade uses configured spread | `spread_cost` advanced glossary |

Copy contradiction:
- [AboutScreen.tsx](/workspaces/Futbolgirlx/src/screens/AboutScreen.tsx:43) says the app is expanding to the WSL "soon"; that is consistent with WSL being hidden until database seed data exists.
- No contradiction was found for valuation, position, float, impact, spread or upcoming-league wording.

## Part E: Safety

### 18. RLS and privileges

Command evidence:

```text
clubs, holdings, leagues, ledger, market_config, portfolio_snapshots,
price_candles_daily, price_ticks, profiles, trades, wallets,
watchlists
```

All 12 rows returned `relrowsecurity=true`.

Function privilege output:

| Function | anon | authenticated | service_role |
|---|---|---|---|
| `execute_trade` | no | yes | yes |
| `tick_prices` | no | no | yes |
| `rollup_daily_candles` | no | no | yes |
| `snapshot_portfolios` | no | no | yes |
| `prune_snapshots` | no | no | yes |
| `prune_price_ticks` | no | no | yes |
| `recompute_anchors` | no | no | yes |

Table grant evidence:
- `anon` has read-only club/league/price/market/view grants; no wallet/holding/trade/ledger grant.
- `authenticated` has SELECT on profiles, wallets, holdings, trades and ledger; no direct INSERT/UPDATE/DELETE wallet grant was exposed.
- The `smoke.sql` test reported `permission denied for table wallets` on direct update and `permission denied for function tick_prices` for authenticated.
- `trades_append_only` and `ledger_append_only` triggers block direct update/delete; the supply migration also provides append-only triggers and tests.

FAIL against the checklist’s literal no-grants condition: authenticated has SELECT grants on profiles, wallets, holdings, trades and ledger. RLS and the observed user-scoped policies still apply, and direct writes are blocked, but SELECT grants do exist. Append-only and admin-function protections pass.

### 19. Secrets

Evidence:

```text
git check-ignore -v .env -> .gitignore:23:.env
git ls-files -- .env -> no tracked file
```

The `.env` file was not read. A safe value-pattern scan of tracked worktree files and branch history found zero potential secret-value matches; environment files, generated `dist`/Supabase temp files and `node_modules` were excluded. No credential values are reproduced here.

### 20. Cron

`supabase/ops/cron_jobs.sql` is a manual operations file, not a migration. It contains:

| Job | Schedule |
|---|---|
| `tick-prices` | `* * * * *` |
| `prune-ticks` | `15 3 * * *` |
| `rollup-candles` | `5 * * * *` |
| `snapshot-portfolios` | `5 * * * *` |
| `prune-snapshots` | `20 3 * * *` |

The rollup occurs at 03:05, before tick pruning at 03:15 and snapshot pruning at 03:20. Local `cron.job` is absent, so schedules have not been activated or verified. Hosted Supabase was intentionally not touched.

## Part F: Hosted database read-only verification SQL

Paste this only in the hosted Supabase SQL Editor. It is read-only.

```sql
-- 8 and 9: leagues, club counts, and the full club table
select l.id,
       l.club_count,
       l.season_label,
       count(c.id) as actual_club_count
from public.leagues l
left join public.clubs c on c.league_id = l.id
group by l.id, l.club_count, l.season_label
order by l.id;

select c.league_id,
       c.id as ticker,
       c.name,
       c.display_name,
       c.valuation_usd,
       c.valuation_source,
       c.float_shares,
       c.initial_price,
       c.anchor_price,
       c.base_anchor_price,
       c.final_rank,
       c.position_adj,
       c.capacity,
       (c.stadium is not null and btrim(c.stadium) <> '') as stadium_present,
       c.shares_held,
       lp.price as latest_price
from public.clubs c
left join public.latest_prices lp on lp.club_id = c.id
order by c.league_id, c.final_rank nulls last, c.name;

-- 9: ticker format and uniqueness
select c.id,
       c.league_id,
       c.id ~ '^[A-Z0-9]{2,5}$' as ticker_format_valid
from public.clubs c
order by c.league_id, c.id;

select id, count(*) as league_global_duplicate_count
from public.clubs
group by id
having count(*) > 1;

-- 10: share/price consistency and league extremes
select league_id,
       float_shares,
       count(*) as club_count,
       min(initial_price) as min_initial,
       max(initial_price) as max_initial,
       count(*) filter (
         where initial_price <> round(initial_price, 2)
       ) as not_two_decimal_exact
from public.clubs
group by league_id, float_shares
order by league_id;

select c.id,
       c.valuation_usd,
       c.float_shares,
       c.initial_price,
       round(c.valuation_usd::numeric / c.float_shares, 6) as expected_initial
from public.clubs c
where c.initial_price <> round(c.valuation_usd::numeric / c.float_shares, 6)
   or c.valuation_usd is null
   or c.float_shares is null
   or c.initial_price is null
   or c.initial_price <= 0;

-- 18: RLS on public tables
select c.relname as table_name,
       c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
order by c.relname;

-- 18: table privileges for anon/authenticated
select table_name, grantee, privilege_type
from information_schema.table_privileges
where table_schema = 'public'
  and grantee in ('anon', 'authenticated')
order by table_name, grantee, privilege_type;

-- 18: append-only triggers
select tg.tgname,
       c.relname as table_name,
       pg_get_triggerdef(tg.oid)
from pg_trigger tg
join pg_class c on c.oid = tg.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and tg.tgname in ('trades_append_only', 'ledger_append_only')
  and not tg.tgisinternal;

-- 18: function execute privileges
select p.proname,
       pg_get_function_identity_arguments(p.oid) as args,
       has_function_privilege('anon', p.oid, 'execute') as anon_exec,
       has_function_privilege('authenticated', p.oid, 'execute') as auth_exec,
       has_function_privilege('service_role', p.oid, 'execute') as service_exec
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'execute_trade',
    'tick_prices',
    'rollup_daily_candles',
    'snapshot_portfolios',
    'prune_snapshots',
    'prune_price_ticks',
    'recompute_anchors'
  )
order by p.proname;

-- 20: pg_cron availability and schedules. The DO block is read-only and
-- reports job name/schedule/active only; it safely handles pg_cron being absent.
do $$
declare
  jobs jsonb;
begin
  if to_regclass('cron.job') is null then
    raise notice 'pg_cron is not enabled; no cron.job table exists';
  else
    execute $q$
      select coalesce(
        jsonb_agg(jsonb_build_object(
          'jobname', jobname,
          'schedule', schedule,
          'active', active
        ) order by jobname),
        '[]'::jsonb
      )
      from cron.job
    $q$ into jobs;
    raise notice 'cron schedules: %', jobs;
  end if;
end $$;

-- 20/hosted tick activity: ticks per club in last 10 minutes
select c.league_id,
       c.id,
       count(t.id) filter (
         where t.created_at >= now() - interval '10 minutes'
       ) as ticks_last_10_minutes
from public.clubs c
left join public.price_ticks t on t.club_id = c.id
group by c.league_id, c.id
order by c.league_id, c.id;

-- Migration application check: tables/functions/columns
select to_regclass('public.clubs') is not null as clubs_table_exists,
       to_regclass('public.trades') is not null as trades_table_exists,
       to_regclass('public.ledger') is not null as ledger_table_exists,
       to_regclass('public.price_ticks') is not null as price_ticks_table_exists,
       to_regclass('public.price_candles_daily') is not null as candles_table_exists,
       to_regclass('public.portfolio_snapshots') is not null as snapshots_table_exists,
       to_regclass('public.holdings') is not null as holdings_table_exists,
       to_regprocedure('public.execute_trade(text,text,bigint)') is not null as execute_trade_exists,
       to_regprocedure('public.tick_prices()') is not null as tick_prices_exists,
       to_regprocedure('public.rollup_daily_candles()') is not null as rollup_exists,
       to_regprocedure('public.snapshot_portfolios()') is not null as snapshot_exists,
       to_regprocedure('public.prune_snapshots()') is not null as prune_snapshots_exists,
       exists (
         select 1
         from information_schema.columns
         where table_schema='public'
           and table_name='clubs'
           and column_name='shares_held'
       ) as shares_held_exists,
       exists (
         select 1
         from information_schema.columns
         where table_schema='public'
           and table_name='clubs'
           and column_name='base_anchor_price'
       ) as base_anchor_price_exists,
       exists (
         select 1
         from information_schema.columns
         where table_schema='public'
           and table_name='clubs'
           and column_name='float_shares'
       ) as float_shares_exists,
       exists (
         select 1
         from information_schema.columns
         where table_schema='public'
           and table_name='clubs'
           and column_name='position_adj'
       ) as position_adj_exists;

-- Migration-created public tables/views from schema, trading and history migrations
select object_name,
       to_regclass('public.' || object_name) is not null as exists
from (values
  ('market_config'), ('leagues'), ('clubs'), ('price_ticks'), ('latest_prices'),
  ('profiles'), ('wallets'), ('holdings'), ('trades'), ('ledger'), ('watchlists'),
  ('wallet_reconciliation'), ('price_candles_daily'), ('portfolio_snapshots')
) as expected(object_name)
order by object_name;

-- Migration-created functions, including trading, supply pricing and history RPCs
select function_signature,
       to_regprocedure(function_signature) is not null as exists
from (values
  ('public.cfg(text)'),
  ('public.execute_trade(text,text,bigint)'),
  ('public.tick_prices()'),
  ('public.prune_price_ticks(interval)'),
  ('public.demand_anchor(text)'),
  ('public.adjust_shares_held()'),
  ('public.block_changes()'),
  ('public.recompute_anchors()'),
  ('public.rollup_daily_candles()'),
  ('public.snapshot_portfolios()'),
  ('public.prune_snapshots()'),
  ('public.price_history(text,text)')
) as expected(function_signature)
order by function_signature;

-- Migration-created columns; zero rows means every expected column exists
select expected.table_name, expected.column_name
from (values
  ('clubs', 'display_name'), ('clubs', 'valuation_usd'),
  ('clubs', 'valuation_source'), ('clubs', 'float_shares'),
  ('clubs', 'initial_price'), ('clubs', 'anchor_price'),
  ('clubs', 'position_adj'), ('clubs', 'shares_held'),
  ('clubs', 'base_anchor_price'), ('price_ticks', 'source'),
  ('holdings', 'qty'), ('price_candles_daily', 'ticks'),
  ('portfolio_snapshots', 'net_worth')
) as expected(table_name, column_name)
where not exists (
  select 1
  from information_schema.columns actual
  where actual.table_schema = 'public'
    and actual.table_name = expected.table_name
    and actual.column_name = expected.column_name
)
order by expected.table_name, expected.column_name;

-- Rename and Swedish-market migration data checks
select
  exists(select 1 from public.clubs where id = 'LA') as renamed_la_exists,
  exists(select 1 from public.clubs where id = 'NYNJ') as renamed_nynj_exists,
  exists(select 1 from public.clubs where id in ('AC', 'GTH')) as old_ticker_exists,
  exists(select 1 from public.leagues where id = 'DAMALLSVENSKAN') as swedish_league_exists,
  (select count(*) from public.clubs where league_id = 'DAMALLSVENSKAN') as swedish_club_count;

-- Migration ledger; verifies applied migration versions without changing them
select version
from supabase_migrations.schema_migrations
where version in (
  '20261122000001',
  '20261122000002',
  '20261129000001',
  '20261201000001',
  '20261202000001',
  '20261202000002'
)
order by version;
```

## Findings

### HIGH

**1. Authenticated users retain SELECT grants on tables covered by the checklist’s no-grants requirement.**

- Evidence: `information_schema.table_privileges` reported SELECT for authenticated on `profiles`, `wallets`, `holdings`, `trades` and `ledger`.
- RLS is enabled on all 12 public tables, function execution is restricted, direct wallet writes fail, and append-only triggers protect trades/ledger. Those controls reduce exposure but do not erase the grants.
- Resolve only if the checklist intends literal absence of authenticated SELECT grants; review each app read path and revoke only with a deliberate replacement plan.

### MEDIUM

**2. Official names remain extractable from the built client data.**

- The default UI-only scanner passes for all 44 source names across NWSL, Damallsvenskan and WSL.
- Strict scanning reports 329 expected source/build matches. A separate built-asset scan found 16/16 NWSL club names and 28/28 Swedish club/stadium terms, with 0/28 WSL terms. WSL is hidden from the app.
- This is a data-in-bundle observation, not a finding that those names currently render in UI. Avoid sending names to the client if the requirement is to keep them undiscoverable.

**3. `supply_pricing.sql` has a nondeterministic tolerance check.**

- It failed once during 500 stochastic ticks, then passed three reset/retries.
- Make the test deterministic or use a statistically justified bound before treating a single pass as stable.

**4. The product tagline is not verified as rendered UI.**

- `Female Football Exchange` occurs in `index.html` metadata/title only. No test establishes it is visible on each screen; visual review remains outstanding.

### LOW

**5. All 14 seeded Damallsvenskan clubs have null stadium capacity.**

- This is a completeness limitation, not a missing ticker, price, valuation or float. Populate only from a verified source or label capacity unavailable in UI.

**6. Lint has one existing Fast Refresh warning.**

- `src/state/AppContext.tsx:630`, `react-refresh/only-export-components`; no lint errors.

WSL has no local database rows by design and is now hidden from league selection, onboarding and market UI until it is seeded. The repo retains its WSL source/CSV files. The hosted database and cron schedules were not checked or changed.

## Files inventory table

| File | Relevance | Purpose |
|---|---|---|
| `data/clubs_se_2027.csv` | Swedish source | Club/ticker, stadium, ownership and financial fields; null source fields retained. |
| `data/standings_se_2026.csv` | Swedish source | Prior season standings; only returning clubs have rank data. |
| `src/data/damallsvenskanData.ts` | Swedish source | Builds 14 Swedish mock clubs and entry prices. |
| `src/data/damallsvenskanData.test.ts` | Swedish test | Club count, floats, ranks and adjustment checks. |
| `src/data/futbolx_data.json` | NWSL source | Official names and data source for NWSL records; not the Swedish seed. |
| `src/data/nwslData.ts` | NWSL source | Maps NWSL data into the shared club model. |
| `src/data/mockData.ts` | League data | Includes clubs only for available mock leagues; WSL omitted. |
| `src/data/mockData.test.ts` | League test | Asserts league list entries have club data and WSL is absent. |
| `src/data/wslData.ts` | WSL source, unused by UI | Preserved WSL source and mock price logic. |
| `src/data/wslData.test.ts` | WSL test | Preserved tests for the standalone WSL source data. |
| `data/clubs_wsl_2027.csv` | WSL source, unseeded | Preserved WSL source data; no matching local DB rows. |
| `supabase/migrations/20261202000002_damallsvenskan_market.sql` | Swedish migration | Inserts league and 14 clubs, computes initial/anchor prices and seed ticks. |
| `supabase/tests/damallsvenskan_market.sql` | SQL test | Validates Swedish market seed/data. |
| `supabase/seed.sql` | NWSL seed | Seeds 16 NWSL clubs; no WSL rows. |
| `supabase/migrations/20261202000001_rename_tickers.sql` | Rename migration | Renames legacy NWSL `AC`/`GTH` IDs to `LA`/`NYNJ`. |
| `src/data/supabase.ts` | Data service | Reads and maps database league/club rows. |
| `src/state/AppContext.tsx` | App state | Filters cached clubs to leagues that have available club data. |
| `src/state/AppContext.test.tsx` | App-state test | Swedish mock trades, cross-league holdings and stale cached-league filtering. |
| `src/screens/LeagueHomeScreen.tsx` | UI | League switcher, standings and market screens. |
| `src/screens/ChooseLeagueScreen.tsx` | UI | Onboarding league selection. |
| `src/screens/ClubNameRender.test.tsx` | UI test | Swedish display/detail checks and WSL absence in the app. |
| `scripts/check_no_official_names.py` | Scanner | Default scans UI paths; strict mode checks broader data/build scope. |
| `scripts/test_check_no_official_names.py` | Scanner test | Default scan source coverage for NWSL, Sweden and WSL. |
| `supabase/ops/cron_jobs.sql` | Manual ops SQL | Five cron schedule statements; not a migration and not executed. |
| `src/screens/HowToUseScreen.tsx` | Copy | Explains currently available NWSL/Swedish league behavior. |
| `src/screens/AboutScreen.tsx` | Copy | Product and upcoming league description. |
| `src/data/glossary.ts` | Copy | Valuation, float, position, impact and spread definitions. |
| `README.md` | Documentation | Product/market setup and Swedish market details. |
| `supabase/README.md` | Documentation | Local Supabase setup. |
| `index.html` | Metadata | Futfex title and tagline metadata. |
| `src/types.ts` | Shared types | League ID and club data model. |

## Manual owner checklist for phone browser

- [ ] Futfex is visibly displayed on splash, landing, league home, club detail, portfolio, profile and about/disclaimer screens.
- [ ] Decide whether the tagline should be visible UI or metadata only; verify its rendering if applicable.
- [ ] Each club card shows ticker plus city label.
- [ ] No official club name is visible.
- [ ] No official stadium, sponsor or player name is visible.
- [ ] Swedish city/stadium text renders å, ä, ö correctly.
- [ ] A Swedish club buy works and the holding appears.
- [ ] A Swedish club sell works and the cash/holding reconcile.
- [ ] Chart ranges 1D, 1W, 1M, 3M and ALL render and update.
- [ ] Dark mode has sufficient contrast on all main screens.
- [ ] NWSL and Damallsvenskan switch correctly.
- [ ] Switching leagues never shows another league's standings or clubs.
- [ ] WSL remains absent from league/onboarding/market UI until its database seed exists.

## What is not done yet

- The hosted Supabase project was not accessed or changed.
- Visual appearance on an actual phone browser was not judged.
- WSL has no local database league or club seed and is intentionally hidden in the app.
- The default official-name scanner covers every current source; official names still exist in data and are extractable from the built JS bundle.
- Cron schedules are documented in `supabase/ops/cron_jobs.sql` but are not active locally; hosted status was not checked.
- Swedish club capacities remain null.
- The stochastic `supply_pricing.sql` check failed once, then passed three reset/retries.
- Authenticated read grants on profiles, wallets, holdings, trades and ledger remain a literal checklist mismatch despite RLS.
