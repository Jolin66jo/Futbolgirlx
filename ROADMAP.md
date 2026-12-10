# Futfex Roadmap

*Last updated 3 December 2026. Dates after today are proposed targets, not commitments. Move them as you go.*

## Status, 3 December 2026
The shared market is live. Sign-up, the 10,000 FXD wallet, buy and sell through the database, server-side price ticks, charts, portfolio, watchlist and profile all work. The front end is **deployed on Cloudflare** at `futbolgirlx.tomtom24.workers.dev`. The hosted Supabase project has migrations 1 to 5 and NWSL only (16 clubs). Damallsvenskan (14) and WSL (14) are built locally (44 clubs) but not yet on the hosted project.

**Next, in order**
1. Re-run the audit; clear the remaining FAIL and PARTIAL items.
2. Apply the tested league and share-count migrations to the hosted project, in filename order, when the owner is ready.
3. Redeploy to Cloudflare so the site shows the new leagues.
4. Harden before outside users: email confirmation on with a proper sender, minimum password length, Turnstile, Supabase redirect URLs.
5. Closed beta.
6. Fantasy league system (design questions are in `HANDOFF.md`, section 9).

## 1. What we are building
**Futfex** ("female football exchange") is a free-to-play virtual stock market for women's football clubs. Users get 10,000 FXD of virtual currency and buy and sell shares at simulated prices. It has real-feeling mechanics (bid and ask spread, price impact, unrealized P&L, watchlists, charts) but **no real money**: nothing can be converted to cash, gift cards or crypto. The owner sets every valuation.

Starting share price = club valuation / 10,000,000 shares, in every league. Prices then move on trading, league position and demand.

## 2. Tech stack
| Layer | Stack |
|---|---|
| Front end | React 18, TypeScript 5, Vite 5, Tailwind 3, lucide-react |
| Routing and state | Custom `screen` state in `App.tsx`; React Context (`AppProvider`, `AuthContext`) |
| Backend | Supabase: Postgres, Auth, RLS, Realtime, pg_cron |
| Trading engine | Atomic `execute_trade` database function; ticks by cron every minute |
| Tests | Vitest and Testing Library, plus SQL tests in `supabase/tests` |
| Dev | GitHub Codespaces, GitHub Copilot, local Supabase on Docker |
| Hosting | **Cloudflare** (deployed; `futbolgirlx.tomtom24.workers.dev`) |
| Payments | **Stripe**, Phase 6 only, with the conditions in section 6 |
| Live data | Licensed football API, called only from the backend (Phase 5) |

**Rule:** only the Supabase URL and `anon` key go in the front end. The `service_role` key is never used in the app.

## 3. Where we are
### Done
- [x] Concept, rules, MVP scope; profile page spec without KYC or payments
- [x] Supabase schema, trade function, ticks, RLS; concurrency-tested (400 concurrent buys, 0 deadlocks)
- [x] Auth, 10,000 FXD wallet, buy and sell, portfolio, trade history, watchlist, profile, CSV export
- [x] Price charts (1D to All), daily candles, portfolio snapshots, live updates
- [x] Simple mode (default) and Advanced mode; glossary and explanation screens
- [x] Demand-sticks pricing (`supply_depth` 5000); hosted and tested
- [x] Official club names hidden from the UI, with a check script
- [x] Ticker rename AC to LA and GTH to NYNJ, applied to the hosted project
- [x] **Deployed to Cloudflare** (`futbolgirlx.tomtom24.workers.dev`)
- [x] Five cron jobs active on the hosted project
- [x] Damallsvenskan and WSL data and migrations written (local only)
- [x] Share count standardized at 10,000,000 per club; buy cap and available-share display connected (local only)
- [x] Audit report committed (`docs/audit/AUDIT_2026-12-03.md`)

### From the 3 Dec audit (open)
- [ ] The default name scan must read club names from every league's data
- [ ] Remove any remaining High/Low valuation display; show provenance only
- [ ] Pricing and help copy still mentions old numbers in places (for example 150000)
- [ ] Old project names (FutbolX, Futbolgirlx) remain in places; package and repo rename later
- [ ] Phone check of the league switcher: no screen may mix leagues

### Open data items
- [ ] Tickers for Sweden and the WSL (owner decides; geographic, unique)
- [ ] Valuations for Sweden and the WSL (owner decides; give the £ and SEK exchange rates used)
- [ ] WSL: Crystal Palace shows 2 wins, 3 draws, 6 losses but 6 points (results give 9); correct before the standings are used

## 4. Roadmap
### Phase 1: Single-player prototype. Done.
### Phase 2: Shared market backend. Done (brought forward from 1 to 21 Dec).
- [x] Supabase project, schema, auth, onboarding, atomic trades, RLS, concurrency tests, server-side ticks, front end on Supabase

### Phase 3: Complete the MVP (now to mid-January 2027)
- [x] Profile page, portfolio history chart, watchlist
- [ ] Market movers and standings dashboard
- [x] Share-count and float-cap fix (local migration and app; hosted project not changed)
- [ ] Add Damallsvenskan and WSL to the hosted market and the app
- [ ] Visible "virtual currency, not real money" disclaimer; terms and privacy pages
- [ ] Compliance scan: nothing converts virtual currency to cash, gift cards or crypto; no wording that implies real securities or investment advice
- [ ] Trademarks: the UI hides official names, but the data and bundle still contain them. Decide with a lawyer: league names, real results and statistics, real player names, and how the app says it is not affiliated with any league or club
- [ ] Milestone: MVP feature-complete

### Phase 4: Closed beta (target mid-January to mid-February 2027)
- [x] Front end deployed on Cloudflare
- [ ] Add the site URL and `http://localhost:5173` to Supabase redirect URLs; set the Site URL
- [ ] Email confirmation on with a proper sender; minimum password length; Cloudflare Turnstile
- [ ] Domain and DNS on Cloudflare
- [ ] Invite 20 to 50 testers; error tracking and basic analytics
- [ ] Tune spread, price impact and drift with real usage
- [ ] Conditional orders (limit, stop-loss, take-profit, trailing stop) and the Pro tier after the beta
- [ ] Milestone: beta review, then decide on public launch

### Phase 5: More leagues, live data, 2027 season
- [ ] Load further leagues the owner lists (same pipeline as `HANDOFF.md`, Appendix B)
- [ ] Choose and license a football data API; nightly ingestion from a backend job
- [ ] Prices driven by live match results
- [ ] Off-season update: transfers, expansion clubs, new valuations
- [ ] Align launch with the 2027 season starts (check each league's schedule)

### Phase 6: Fantasy league system and revenue
- [ ] Fantasy league system: settle the six design questions in `HANDOFF.md`, section 9, then design schema, security and prompts
- [ ] Private friend leagues; sponsor-funded tournaments (free to enter; legal check first)
- [ ] Player trading, once real player data exists
- [ ] Pro tier, currency packs, affiliate links, taken through **Stripe** only after the section 6 checks
- Leaderboards were dropped (29 Nov 2026). They return only inside the fantasy system, if the owner wants them.

## 5. Rules that must not break
1. Virtual currency only: no cash-out, gift cards or crypto, ever.
2. No KYC, bank linking or real-money payment code until a monetization phase is deliberately started.
3. Every value shows where it came from ("Forbes 2026" or "Futfex valuation"); unknown values display "n/a", never 0. No confidence grades.
4. Copy says "free-to-play game" and "virtual currency", never "invest" or promises of gains.
5. API keys live on the server only.
6. The UI never displays official club names or logos. Run `python3 scripts/check_no_official_names.py` before every release.
7. Every league uses 10,000,000 shares: `initial_price` = `valuation_usd` / 10,000,000. No league gets its own share count.
8. Never edit an applied migration; add a new one. Never touch the hosted project except by the owner, in filename order, after local tests pass.

## 6. Decisions made
| Date | Decision | Notes |
|---|---|---|
| 21 Nov 2026 | **Supabase** backend; **Cloudflare** hosting, DNS, CDN and WAF; **Stripe** for future payments | Stripe is Phase 6 only |
| 22 Nov 2026 | **Pricing:** valuation sets the start; final regular-season position sets the base level (+6% for 1st to -6% for last); playoffs do not affect price | Values live in `market_config` |
| 22 Nov 2026 | **The UI never shows official club names.** Ticker plus a city or place label | Display rule only; data is unchanged |
| 22 Nov 2026 | **Tickers identify clubs**, unique across all leagues | Geographic, never nicknames (hence LA and NYNJ) |
| 29 Nov 2026 | **Simple mode by default, Advanced mode as an option.** Glossary entry for every feature. No leaderboards. The long-run price is never shown | Paid tiers gate quantity and convenience, not the existence of a tool |
| 1 Dec 2026 | **Demand sticks:** shares held raise the long-run level (`supply_depth` 5000) | Buy then sell returns the level exactly |
| 3 Dec 2026 | **No data grading.** The owner supplies data and sets valuations; provenance labels only | Flag only what would break the product |
| 3 Dec 2026 | **Brand: Futfex**, "female football exchange" | Repo and package still say Futbolgirlx |
| 3 Dec 2026 | **One share count for every league: 10,000,000.** `initial_price` = valuation / 10,000,000, same as the NWSL | `supply_depth` and `max_order_qty` stay global. Float cap enforced in `execute_trade` |
| 3 Dec 2026 | **Cloudflare deployment exists** at `futbolgirlx.tomtom24.workers.dev` | No second deployment needed; redeploy to ship changes |

### Conditions before any Stripe work
1. **Closed-loop currency.** FXD must never be convertible or transferable between users for value. Confirm Stripe's position on virtual currency directly with Stripe.
2. **Sponsor-funded prizes.** Free-to-enter, sponsor-funded prizes may still need Stripe approval. Ask before launching tournaments, and get legal advice.
3. **"Trading" language.** Describe the product as a free-to-play game, not an investment product, in the app, store pages and the Stripe application.
4. **Mobile apps.** In-app purchases normally go through Apple and Google billing, not Stripe.
5. **Legal review** of terms, privacy and the virtual-currency rules before the first real payment.

## 7. Open decisions
- Data API: API-Football or another provider? Needed by Phase 5.
- Fantasy league design (six questions in `HANDOFF.md`, section 9).
- Account reset policy when a league's valuations change.
- Domain and logo.
- WSL: how the app describes real clubs' results and identities (lawyer, Phase 3).