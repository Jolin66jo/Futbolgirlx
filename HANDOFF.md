# Futfex: handoff guide for a new chat

*Written 3 December 2026. Paste this whole file at the start of the next chat, then say what you want to do next.*

---

## 1. What we are building

**Futfex** ("female football exchange") is a free-to-play virtual stock market for women's football clubs. Users get 10,000 FXD of virtual currency, then buy and sell shares in clubs at a live bid and ask price. There is no real money and no cash-out, ever. The owner is building "the book": the owner sets every club's valuation and decides how each league is priced.

**Plan, in this order**
1. Get as many leagues as possible loaded and integrated into one market (NWSL is live; Damallsvenskan and the WSL have data and are being integrated).
2. Then build a **fantasy league system** on top of the market (to be designed; see section 9).

**Why a game, not a finance product.** FXD is closed-loop: it can never be converted to cash, gift cards or crypto. Copy says "free-to-play game" and "virtual currency", never "invest" or promises of gains. Payment providers treat investment language as a financial service, so this wording is a rule.

---

## 2. Working rules (the owner's instructions)

**About data** (owner instruction, 3 Dec 2026)
- The owner supplies the data and decides all valuations. Treat supplied data as the source of truth and use it.
- **No grading.** No High/Low confidence labels, no "unverified" tags, no data-quality commentary in the app, the docs or the CSVs. Provenance labels only: "Forbes 2026" where a published figure exists, otherwise "Futfex valuation".
- Flag only what would **break the product** (arithmetic that doesn't reconcile and feeds a price, duplicate or invalid tickers, missing required fields). One line, then carry on.
- It is a game. Values can be changed later; the priority is getting it working now.

**About names**
- The UI **never displays official club names** (and no logos). It shows the **ticker** large with a **city or place label** small, for example `ORL · Orlando`.
- Official names, stadium, sponsor and player names stay in the data and database; this is a display rule only. `python3 scripts/check_no_official_names.py` enforces it on UI code (`--strict` also scans data and the build).
- New tickers use 3 to 5 letters taken from a club's name or place. Tickers are unique across **all** leagues and cannot be renamed once trades exist for them (the `trades` table is append-only).

**About working with the owner**
- The owner works from a phone in a browser (GitHub Codespaces and the Supabase dashboard). Give short, numbered, copy-paste steps.
- The owner builds with GitHub Copilot (agent mode). The assistant writes staged prompts: one commit per step, run `typecheck`, `lint`, `test`, `build` and `check:names` after each step, never touch the hosted Supabase project, never edit an existing migration (add a new one), never use or print the `service_role` key.
- Copilot cannot judge how screens look. Visual checks are done by the owner on a phone.

---

## 3. Tech stack

| Layer | What |
|---|---|
| Front end | React 18, TypeScript 5, Vite 5, Tailwind 3, lucide-react |
| Routing | Custom `screen` state in `src/App.tsx` (no React Router) |
| State | React Context (`AppProvider` for market and portfolio, `AuthContext` for the session) |
| Charts | Custom SVG (`PriceChart`) |
| Backend | **Supabase**: Postgres, Auth (email), row-level security, Realtime, pg_cron |
| Tests | Vitest and Testing Library (56 tests at the last report), plus SQL tests in `supabase/tests` |
| Dev | GitHub Codespaces, GitHub Copilot, local Supabase on Docker (`SUPABASE_EXPERIMENTAL_STACK=1 npx supabase start`) |
| Hosting (planned) | **Cloudflare Pages** (build `npm run build`, output `dist`, `NODE_VERSION=20`) |
| Payments (later) | **Stripe**, only after the conditions in section 10 |
| Repo | `github.com/Huggfhhh/Futbolgirlx` (a fork; `upstream` is `Jolin66jo/Futbolgirlx`) |

Secrets: only the Supabase URL and **anon** key go in `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), which is git-ignored. The `service_role` key is never used in the app.

---

## 4. How the market works

**Pricing (all numbers live in the `market_config` table)**
- **Starting price** = club valuation divided by the league's share count. NWSL currently divides by 10,000,000 (see open item 1 in section 7).
- **Base level** (anchor before demand) = starting price × (1 + position adjustment). The adjustment comes from the club's **final regular-season rank**: +6% for 1st to −6% for last, linear, scaled to the league's club count. **Playoffs do not affect price.**
- **Demand sticks.** Long-run level = base level × (1 + `shares_held` ÷ `supply_depth`), clamped to 0.5×–2× the starting price. `supply_depth` is 5000 on the hosted project. Buying then selling the same amount returns the level exactly. `shares_held` is kept by a trigger on `holdings`.
- **Trades:** buys fill at the ask and sells at the bid (0.2% total spread). Each trade moves the price immediately by `min(5%, qty ÷ supply_depth)`. Max order 100,000 shares. The system is always the counterparty; there is no order book and no buyer is needed.
- **Tick:** every minute each price takes a small random step (about ±0.4%) plus a 1% pull toward its long-run level, within the 0.5×–2× bounds.
- **Not shown to users:** the anchor price. Showing it would make the market trivial. Users see valuation, league position and "held by players".

**User features built**
- Email sign-up and login, 10,000 FXD wallet, buy and sell through the database function `execute_trade`, portfolio (cash, holdings, net worth at bid, unrealized P&L), trade history, watchlist, profile page (display name, return, best and worst holding, activity, CSV export, theme, password), price charts (1D, 1W, 1M, 3M, All) from real ticks and daily candles, live price updates.
- **Simple mode** (default: plain wording, shares stepper, one estimated total) and **Advanced mode** (by-amount sizing, order preview with spread cost and price impact, extra stats).
- Glossary with InfoTips, plus explanation screens, in plain game language.
- Branding: **Futfex** with the tagline "female football exchange". (Repo and package name are still Futbolgirlx.)

---

## 5. Database (Supabase)

**Tables:** `market_config`, `leagues`, `clubs`, `price_ticks`, `profiles`, `wallets`, `holdings`, `trades` (append-only), `ledger` (append-only), `watchlists`, `price_candles_daily`, `portfolio_snapshots`. **Views:** `latest_prices`, `wallet_reconciliation` (difference must always be 0).

**Functions:** `cfg`, `handle_new_user` (profile, wallet, 10,000 FXD grant), `execute_trade` (atomic, locks club then wallet), `tick_prices`, `prune_price_ticks`, `demand_anchor`, `recompute_anchors`, `rollup_daily_candles`, `snapshot_portfolios`, `prune_snapshots`, `price_history`.

**Security:** RLS on every table. Users read only their own wallet, holdings, trades, ledger and snapshots; nobody writes them directly; all trades go through `execute_trade`. `anon` can read only `clubs`, `leagues`, `market_config`, `price_ticks`, `price_candles_daily`, `latest_prices`. Service functions (`tick_prices`, rollup, snapshots, prunes, `recompute_anchors`) are executable by `service_role` only.

**Migrations, in order**
1. `20261122000001_schema.sql`
2. `20261122000002_trading.sql`
3. `20261129000001_history.sql`
4. `20261201000001_supply_pricing.sql`
5. `20261202000001_rename_tickers.sql` (AC to LA, GTH to NYNJ; refuses to run if trades exist for the old tickers)
6. `20261202000002_damallsvenskan_market.sql` (written by Copilot)
7. `20261203000001_wsl_market.sql`
8. `20261203000002_share_count_and_float_cap.sql`
9. `20261203000003_value_based_supply_depth.sql`
10. `20261203000004_swedish_tickers_and_valuation_labels.sql`
11. `20261204000001_owner_valuations.sql`
12. `20261204000002_damallsvenskan_stadium_capacity.sql`
13. `20261204000003_rename_wsl_tickers.sql` (renames 13 WSL tickers; refuses if trades or holdings exist)

**Hosted project state, as last confirmed by the owner:** migrations 1 to 4 applied; `supply_depth` = 5000; five cron jobs active (`tick-prices` every minute, `rollup-candles` and `snapshot-portfolios` at minute 5 each hour, `prune-ticks` 03:15, `prune-snapshots` 03:20) and ticking successfully. Whether migrations 5 and 6 are applied is not confirmed; check with the hosted SQL block in the audit report.

**How the owner applies a migration to the hosted project (phone):** open the file on GitHub, tap Raw, select all and copy, paste into Supabase SQL Editor, run **once**. Check what exists first; never re-run a migration that is already applied.

**Local tests:** `npx supabase db reset`, then run every file in `supabase/tests/` (`smoke`, `security_and_concurrency`, `history_and_snapshots`, `supply_pricing`) and `bash supabase/tests/run_concurrency_test.sh` (400 concurrent buys: 0 deadlocks, wallet and ledger reconcile).

---

## 6. Leagues and data

**Pipeline for each league**
1. Standings and results (CSV).
2. Clubs: place, stadium, owner and structure, finances (CSV, supplied by the owner).
3. **Tickers** (owner chooses; new tickers use 3 to 5 letters from a club's name or place, unique across leagues).
4. **Valuations** (owner decides; USD in the database).
5. **Share count** for the league, so prices are readable.
6. Seed and migration for the league (new migration file, never edit an old one).
7. App: league switcher, club pages, glossary copy, tests, name check.
8. Apply to hosted project in the right order.

**NWSL (live): 16 clubs.** Tickers: BAY, BOS, CHI, DEN, HOU, KC, LA, LOU, NC, NYNJ, ORL, POR, SD, SEA, UTA, WAS. Valuations: Forbes 2026 figures for 14 clubs; Boston ($130M) and Denver ($180M) are owner valuations. Final 2026 regular-season ranks drive the position adjustment. Data in `src/data/futbolx_data.json` (clubs, seasons 2024 to 2026, attendance, 40 recent matches, 240 results).

**Damallsvenskan 2027 (Sweden): 14 clubs.** 11 returning, FC Rosengård reinstated, IF Elfsborg and IFK Göteborg promoted. Relegated or folded: Växjö DFF, IK Uppsala. Files: `standings_se_2026.csv` (final 2026 table), `clubs_se_2027.csv` (stadium, owner, structure, finances in tkr SEK). Promoted clubs have no top-flight rank: position adjustment 0%. Season label `2026`. Copilot has written a migration and data for it; its state needs the audit.

**WSL 2026-27 (England): 14 clubs, 11 of 26 matchdays played** (as of 2 Dec 2026). Files: `standings_wsl_2026_27.csv`, `clubs_wsl_2026_27.csv` (stadium, owner, structure, £m finances). Position adjustment is anchored on the **2025-26 finish** for the 11 returning clubs (12-club scale) and 0% for the 3 promoted clubs (Birmingham City, Crystal Palace, Charlton), recomputed when the season ends in May 2027. Season label `2026-27`. Tickers use 3 to 5 letters from each club's name or place.

**Data files in the repo**
- `src/data/futbolx_data.json`: NWSL app data. Has `clubs`, `matches`, `results`; each club has `ticker`, `league`, `displayName`.
- `data/*.csv`: reference CSVs for each league (`valuations_v2`, `standings_v2`, `stadium_commercial_v2`, `players_v2`, `matches_v2`, `market_brand_v2`, `clubs_v2` for the NWSL, plus the Sweden and WSL files above). Use `clubs_wsl_2026_27.csv` instead of the older `clubs_wsl_2027.csv`.
- `supabase/seed.sql`: generated from the JSON; regenerate, never hand-edit.
- `docs/audit/SWEDEN_AND_PLATFORM_AUDIT_2026-12-03.md`: the audit report (see section 7).

**Other leagues:** the owner will list them. Same pipeline as above.

---

## 7. Where we are and what is open

**State on 3 Dec 2026.** An audit report is in the repo. Its results: FAIL on names appearing in the built bundle (this is by design while data keeps official names) and on cron being only in migration comments; PARTIAL on WSL not being in the local database, the name scanner covering only the NWSL, and a few completeness checks. After that the owner told Copilot to put the Swedish and WSL leagues back in using the supplied data. **First task in the next chat: re-run the audit prompt (Appendix A) and use its report as the starting point.**

**Open items**
1. **Share count per league.** NWSL data has `float_shares` = 1,000,000 while price = valuation / 10,000,000 and the glossary says 10,000,000; the club page's "% of float" uses 1,000,000. Fix by giving each league one share count (market cap = valuation) and expressing `supply_depth` as a percentage of float so leagues behave alike. Suggested: NWSL 10,000,000; a league with smaller valuations uses fewer shares so prices stay readable (for example 1,000,000).
2. **Tickers** for Sweden and the WSL (owner decides). Check any Copilot-generated ticker such as `HIF` against the geographic rule before it reaches the hosted database.
3. **Valuations** for Sweden and the WSL (owner decides; WSL finances are in £, give the exchange rate used).
4. **Remove the valuation High/Low grading** from the app: show provenance only ("Forbes 2026" or "Futfex valuation"). Hosted SQL to run: `update public.clubs set valuation_confidence = 'High'; update public.clubs set valuation_source = 'Futfex valuation' where valuation_source like 'Game estimate%';` then a Copilot prompt to stop displaying `conf` / `valuation_confidence` and update the valuation glossary text.
5. Fix the scanner so the default scan reads club names from every league's data.
6. Put the five cron statements in `supabase/ops/cron_jobs.sql` (documented in section 5).
7. Crystal Palace in the WSL file has 2 wins, 3 draws, 6 losses but 6 points (results give 9). Confirm or correct before the standings are used.
8. Apply migrations 5 and 6 (and any new league migrations) to the hosted project only after local tests pass.

**Launch preparation (not done)**
- Deploy to Cloudflare Pages; add the site URL and `http://localhost:5173` to Supabase redirect URLs.
- Turn email confirmation back on with a proper email sender (Supabase's built-in sender is heavily limited); minimum password length; signup abuse protection (Cloudflare Turnstile).
- Closed beta with 20 to 50 people.
- Legal: trademark exposure of using real clubs' results and identities (the UI already hides names), terms, privacy and refund pages.

---

## 8. Decisions already made (do not reopen unless the owner asks)

- Supabase backend, Cloudflare Pages hosting, Stripe for future payments.
- Closed-loop virtual currency only; no short selling, no leverage, no cash-out.
- Prices: valuation sets the start; final regular-season position sets the base level; **demand sticks** (shares held raise the level); playoffs do not count.
- No leaderboards for now; they return only inside the fantasy system if the owner wants them.
- **Simple mode by default, Advanced mode as an option**; every feature gets a glossary entry; do not show the anchor price.
- Conditional orders (limit, stop-loss, take-profit, trailing stop), market bots and the Pro tier come **after** the closed beta. Paid tiers would gate quantity and convenience, not the existence of a tool.
- The UI never shows official club names; tickers identify clubs.
- Quantity stepper with plus and minus buttons (small prompt written; confirm in the audit that it was built).

---

## 9. Fantasy league system (next big build, after the leagues)

Not designed yet. The next chat should settle these questions first:
1. What is a fantasy league here: a private league among friends who each trade the same market, scored on portfolio return over a period, or a separate team-picking game scored from real match results?
2. Scoring period (matchweek, month, season) and tie-breaks.
3. Joining: invite codes or links; public versus private leagues; maximum size.
4. Prizes: virtual only, or sponsor-funded and free to enter (needs a legal check; never an entry fee).
5. Privacy: a function that exposes only display name and score, never wallets, with row-level security kept intact.
6. Starting capital per fantasy league (fresh 10,000 FXD wallet per league, or the main wallet).

Design the schema, security and prompts only after those answers.

---

## 10. Money (later)

Monetisation order: cosmetics and Pro plan first; sponsored features and private leagues next; currency packs, ads and tournaments only later. Rules: nothing ever converts to cash; paid features gate quantity and convenience; confirm Stripe's restrictions on virtual currency and on prize games in writing before building; if mobile apps are ever shipped, in-app purchases follow Apple and Google billing. Get legal advice before taking real payments.

---

## 11. Repo map

```
Futbolgirlx/
├── ROADMAP.md, HANDOFF.md, CONTEXT.md, README.md
├── data/                      reference CSVs for each league
├── docs/audit/                audit reports
├── scripts/                   check_no_official_names.py, backfill_history.py
├── src/
│   ├── App.tsx, config.ts, types.ts
│   ├── components/            UI pieces (ClubCard, BottomNav, Logo, InfoTip, PriceChart, UiModeControl ...)
│   ├── screens/               Landing, LeagueHome, ClubDetail, Portfolio, Profile, TradeSheet, Auth, HowToUse ...
│   ├── state/                 AppContext.tsx, AuthContext.tsx
│   ├── lib/                   market.ts, pricing.ts, supabase.ts
│   └── data/                  futbolx_data.json, nwslData.ts, supabase.ts, glossary.ts, index.ts, league data files
└── supabase/
    ├── migrations/            the six migrations above
    ├── seed.sql, config.jsonc, README.md
    └── tests/                 smoke, security_and_concurrency, history_and_snapshots, supply_pricing, concurrency runner
```

---

## Appendix A. Audit prompt (paste into Copilot; report only, no code changes)

```
Audit this repo and write a report. Do NOT change any application code, data, SQL or config. The only file you may create is docs/audit/AUDIT_<date>.md (date from `date +%F`), and the only commit is that file. Do not touch the hosted Supabase project, do not read or print .env, never print any key. Every PASS needs the command and a real output excerpt. Mark anything you could not run as NOT CHECKED. Do not describe intended behaviour as verified behaviour.

A. What exists: last 25 commits grouped by topic; inventory of every league file (data, migrations, seeds, scripts, source, tests) with a one-line purpose; list of migrations in order and what each changes.
B. Does it work: `npx supabase db reset`; every file in supabase/tests plus the concurrency runner; typecheck, lint, test, build, check:names and check:names --strict; a local trade on a club from each league through execute_trade with wallet reconciliation difference 0, then tick_prices adds a tick for every club in every league (roll back afterwards).
C. Data, club by club: one table of ALL clubs in ALL leagues: league, ticker, display_name, valuation_usd, valuation_source, float_shares, initial_price, anchor_price, base level, final_rank, position_adj, capacity, stadium present, shares_held, latest price. Flag null or zero values the UI or pricing needs. Confirm each leagues row matches its seeded club count; tickers match ^[A-Z0-9]{2,5}$, are unique across leagues, and list them all so the owner can review them; position adjustment is scaled to each league's club count; initial_price equals valuation divided by the league's share count (report the share count per league and any mismatch with float_shares); lowest and highest price per league; Swedish characters survive into the database and UI.
D. Product: where "Futfex", "FutbolX", "Futbolgirlx" appear and any leftover old name; the Futfex name and tagline render on every screen; check:names covers every league's names; no official names rendered in the UI; no valuation confidence or High/Low label displayed anywhere; the league switcher shows every seeded league and no screen mixes leagues; the glossary and how-to match the implemented pricing rules; whether the first-run tour, glossary screen and quantity stepper exist.
E. Safety: RLS on every public table; anon and authenticated have no grants on wallets, holdings, trades, ledger, profiles; trades and ledger reject direct update and delete; service functions not executable by anon or authenticated; .env is ignored and untracked; no key-like strings in the repo or git history (report file and line only); the cron schedule is documented and the rollup runs before the nightly prune.
F. Hosted: write read-only SQL the owner can paste into the Supabase SQL Editor to verify the same facts, plus `select jobname, schedule, active from cron.job`, price_ticks per club in the last 10 minutes, and whether each repo migration's tables, functions and columns exist.

Report format: summary table of every check (PASS, FAIL, PARTIAL, NOT CHECKED with a one-line reason); the full club table; findings ranked CRITICAL, HIGH, MEDIUM, LOW with file, line, evidence and a suggested fix (do not apply it); files inventory; a short manual checklist for the owner on a phone browser; a "not done yet" list. Commit only the report and reply with the summary table and the CRITICAL and HIGH findings.
```

## Appendix B. Prompt template for adding a league

```
Add the league <NAME> (<N> clubs, season label <LABEL>) to the market. Inputs are data/<standings file> and data/<clubs file> plus the owner's tickers, valuations (USD) and share count for this league, which I will paste below. Work in steps; after each step run typecheck, lint, test, build and check:names (and the supabase tests for database steps), then commit. Never edit an existing migration, never touch the hosted Supabase project, never use the service_role key, never display official club names (ticker plus display name only), never show valuation confidence or High/Low labels (provenance only: "Forbes 2026" or "Futfex valuation").
1. New migration and a generated seed: leagues row, clubs rows (id = ticker, valuation_usd, float_shares = the league share count, initial_price = valuation / share count, final_rank and season_label from the standings, position_adj scaled to the league's club count, 0 for clubs with no rank), one seed price tick per club. Express supply_depth as a share of each league's float if the open item for share counts is already decided; otherwise leave it unchanged.
2. App data layer and league switcher: show the league in the switcher, its clubs, standings and club pages; no screen may mix leagues.
3. Glossary and copy: no changes except league-specific wording; keep game and virtual-currency language.
4. Tests: club count, unique tickers across all leagues, prices above zero, name check covers this league, a trade on one of its clubs, tick_prices covers it.
Finish with a short report: results, files changed per commit, anything you could not do.
```
