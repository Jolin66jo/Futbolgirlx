# FutbolX Roadmap

*Last updated: 3 December 2026. Dates after today are proposed targets, not commitments. Move them as you go.*

## Status update, 3 December 2026
The local Supabase market loop and all three seeded leagues (NWSL, WSL, and Damallsvenskan; 44 unique tickers) are working. Per-club depth is value-based in FXD, all clubs use a 10,000,000-share float, and the Swedish ticker and valuation-label updates are applied locally. Pricing, float-cap, and concurrency checks pass against the local database. No hosted Supabase project was changed.

The app is connected to Supabase for auth, market data, trading, and portfolio reads. The official-name check passes. The hosted migration and production deployment remain future owner-directed work.

Next, in order: (1) decide when to apply reviewed migrations to the hosted project; (2) confirm the shared-market test with two accounts; (3) deploy to Cloudflare Pages; (4) harden before outside users (email confirmation, signup abuse protection, auth redirect URLs); (5) closed beta.


## 1. What we are building

**FutbolX** is a virtual stock market for women's football clubs, currently seeded for the NWSL, WSL, and Damallsvenskan. Users get 10,000 FXD of virtual currency and buy and sell shares in 44 clubs at simulated prices. The market has real-feeling mechanics (bid/ask spread, price impact, unrealized P&L, watchlists, charts), but **no real money**: nothing can be converted to cash, gift cards or crypto.

Starting share price = club valuation ÷ 10,000,000 shares. Player-held shares affect the long-run level based on their FXD value; orders move price immediately, and simulated ticks add noise and pull prices toward the anchor. Real match results, form, and attendance are future price drivers.

## 2. Tech stack

| Layer | Now | Planned |
|---|---|---|
| Front end | React 18, TypeScript 5, Vite 5, Tailwind 3, lucide-react | Same |
| Routing | Custom `screen` state in `App.tsx` | Keep, or add React Router when URLs need to be shareable |
| State | React Context for UI/local demo; Supabase for shared-market state | Keep Context for UI and local demo mode |
| Charts | Custom SVG components | Same |
| Data | Seeded Supabase market data and static league data for local/demo mode | Licensed live-data ingestion |
| Backend | Supabase schema, Auth, row-level security and trading functions tested locally; hosted project unchanged | Apply reviewed migrations and verify hosted setup when authorized |
| Trading engine | Atomic Supabase `execute_trade()` plus local demo engine | Continue security and edge-case hardening |
| Price ticks | Local demo ticks and Supabase tick function | Verify hosted schedule after authorized deployment |
| Tests | Vitest + Testing Library and local Supabase SQL/concurrency checks | CI coverage and production smoke checks |
| Dev environment | GitHub Codespaces, Copilot | Same, plus CI on pull requests |
| Hosting, CDN, DNS | None (local dev) | **Cloudflare**: Pages for the front end, plus DNS, CDN and WAF (decided 21 Nov 2026) |
| Payments | None | **Stripe**, Phase 6 only, with the conditions in section 6 (decided 21 Nov 2026) |
| Live data | None (API keys are empty constants) | Licensed football API, called only from the backend |

**Rule:** API keys never go in client code. `config.ts` currently holds empty key constants; do not paste real keys there.

## 3. Where we are (21 Nov 2026)

### Done
- [x] Product concept, rules and MVP scope (`CONTEXT.md` is still a template, see section 4)
- [x] Profile page spec, with KYC and payment items removed
- [x] Monetization plan (roadmap items only)
- [x] Repo `Futbolgirlx` in Codespaces: UI, trade sheet, portfolio, pricing library, localStorage persistence
- [x] Typecheck, build and tests passing; lint errors fixed (commit `402b28c`)
- [x] Trade logic fixes: oversell now errors, net worth uses bid price
- [x] NWSL league wired in (16 clubs), 4-second price ticks, order price impact, 0.2% spread
- [x] Sourced datasets: valuations, standings (2024–26), stadium and attendance, players, last 40 matches, all 240 results, metro and TV market
- [x] `futbolx_data.json` rebuilt from those tables (21 Nov 2026)
- [x] Platform decisions made (21 Nov 2026): Supabase backend, Cloudflare hosting, Stripe for future payments

### In progress
- [ ] Copilot: load the new JSON, add price drivers, valuation labels, hide player trading (prompt issued 21 Nov)

### Known data gaps (none block the app)
- [ ] Player ages and market values (Transfermarkt or a licensed API)
- [ ] Instagram, TikTok and X follower counts (all null)
- [ ] Stadium status now filled from a secondary (AI-generated) overview: confirm against club or league pages. Houston's NWSL capacity (7,000 vs 22,039 full) needs a primary source
- [ ] Club founding years filled from a secondary (AI-generated) overview: confirm against club or league pages
- [ ] 2024 attendance: Bay, Washington, North Carolina, Seattle unverified
- [ ] Nielsen TV rank: Boston, Denver, Houston, Washington missing
- [ ] Marta (Orlando): confirm she is still on the roster
- [ ] Boston and Denver valuations are game estimates ($130M and $180M), not published values
- [ ] Spot-check a sample of Forbes valuations directly on forbes.com

## 4. Roadmap

### Phase 1: Finish the single-player prototype (21–30 Nov 2026)
- [ ] 22 Nov: Replace the JSON in `src/data/`, run the app, check cards, club pages, buy and sell, refresh persistence
- [x] ~~Record the 2026 final result~~ Not needed: playoffs do not affect price (decided 22 Nov 2026)
- [ ] 24 Nov: Price drivers live (form, goal difference, attendance), capped at ±0.3% per tick
- [ ] 24 Nov: Valuation labels ("Forbes 2026" or "Game estimate") and a data-sources page
- [ ] 26 Nov: Player trading hidden for NWSL; players shown read-only
- [ ] 28 Nov: Housekeeping: rename the package, rewrite `CONTEXT.md` and `README.md` with the real stack and rules, remove unused scaffolding comments
- [ ] 30 Nov: **Milestone: prototype review.** Walk every screen and note what is fake or wrong.

### Phase 2: Shared market backend (1–21 Dec 2026)
- [x] 22 Nov: Schema, trade function, price tick, RLS and seed written in `supabase/` (**untested**: run `supabase/tests/smoke.sql`)
- [ ] 1–3 Dec: Supabase project; schema for users, wallets, clubs, price_ticks, trades, holdings, watchlists and an append-only ledger
- [ ] 4–7 Dec: Auth (email) and onboarding with the 10,000 FXD grant
- [ ] 8–12 Dec: Atomic buy/sell database function, row-level security, concurrency tests
- [ ] 13–16 Dec: Server-side price tick job; clients subscribe to price updates
- [ ] 17–21 Dec: Move the front end from `localStorage` to Supabase; migrate or reset existing local accounts
- [ ] 21 Dec: **Milestone: two people on different devices trade in the same market**

### Phase 3: Complete the MVP (22 Dec 2026–18 Jan 2027)
- [ ] Profile page from the original spec (email-verified badge, net worth, performance chart, activity filters, watchlist, privacy toggle); **no KYC, payment methods or withdrawals**
- [ ] Portfolio history chart (1W / 1M / 3M / All) and best/worst holdings
- [ ] Watchlist with price-alert toggles
- [ ] Market movers and standings dashboard
- [ ] Visible "virtual currency, not real money" disclaimer; terms and privacy pages
- [ ] Compliance scan of the repo: nothing converts virtual currency to cash, gift cards or crypto; no wording that implies real securities or investment advice
- [ ] Trademarks: the UI already hides official club names (22 Nov 2026), but the data and bundle still contain them. Decide with a lawyer: use of the league name, real results and statistics, real player names, and how the app describes itself (not affiliated with the league or any club)
- [ ] 18 Jan: **Milestone: MVP feature-complete**

### Phase 4: Closed beta (19 Jan–15 Feb 2027)
- [ ] Deploy: Cloudflare Pages for the front end, Supabase production project, domain and DNS on Cloudflare
- [ ] Keep secrets out of the front end: Supabase `anon` key only in the client; service keys and data-API keys only in Supabase edge functions or Cloudflare environment secrets
- [ ] Invite 20–50 testers; collect bugs and confusion points
- [ ] Error tracking and basic analytics
- [ ] Fix top issues; tune spread, price impact and drift caps with real usage
- [ ] 15 Feb: **Milestone: beta review**, then decide on public launch

### Phase 5: Live data and 2027 season (Feb–Mar 2027)
- [ ] Choose and license a football data API
- [ ] Nightly ingestion (results, standings, rosters, attendance) from a backend job
- [ ] Prices driven by live match results
- [ ] Off-season update: transfers, expansion clubs, new valuations (Forbes and Sportico update each spring)
- [ ] Align launch with the NWSL 2027 season start (check the league schedule)

### Phase 6: Engagement and revenue (after launch)
- [x] ~~Leaderboards, ranks and badges~~ Dropped (29 Nov 2026): not wanted
- [ ] Private friend leagues
- [ ] Seasonal tournaments with sponsor-funded prizes (free to enter): these need some kind of ranking, so revisit now that leaderboards are dropped
- [ ] Player trading, once real player data exists
- [ ] Pro tier (analytics, private leagues), currency packs, affiliate links, taken through **Stripe** only after the checks in section 6

## 5. Rules that must not break
1. Virtual currency only: no cash-out, gift cards or crypto, ever.
2. No KYC, bank linking or real-money payment code until (and unless) a monetization phase is deliberately started.
3. Every data field shows where it came from; unknown values display "n/a", never 0.
4. Published valuations and game estimates stay separate and labelled.
5. API keys live on the server only.
6. The UI never displays official club names or logos. Run `python3 scripts/check_no_official_names.py` before every release.

## 6. Decisions made

| Date | Decision | Notes |
|---|---|---|
| 21 Nov 2026 | **Supabase** is the backend | Postgres, Auth, row-level security, edge functions and scheduled jobs. One server runtime to start with, so no separate Workers backend yet |
| 21 Nov 2026 | **Cloudflare** for hosting, DNS, CDN and WAF | Front end on Cloudflare Pages. Add Workers later only if a clear need appears |
| 22 Nov 2026 | **Pricing rule**: valuation sets the starting price; final regular-season league position sets the base anchor (first = +6%, last = -6%); playoffs do not affect price | Keeps prices tied to the full-season record, not one match. Values live in `market_config` |
| 3 Dec 2026 | **Value-based depth**: the long-run anchor is `base_anchor × (1 + shares_held / club_depth)`, where `club_depth = greatest(1, supply_depth_value / initial_price)` and `supply_depth_value` is 100,000 FXD. Instant trade impact is `min(impact_cap, qty / club_depth)` (max 5%), so depth is measured in FXD, not a fixed share count | The share float is 10,000,000 per club. The old `supply_depth` row is retained but unused. |
| 22 Nov 2026 | **The UI never shows official club names.** Clubs appear as ticker plus city label. Official names, stadiums, sponsors and players stay in the data because valuation, attendance and future player trading use them | A display rule only; the data is unchanged. If you later want to strip names from the shipped data too, that is a separate step |
| 29 Nov 2026 | **Simple mode by default, Advanced mode as an option.** New users see plain wording and market orders only; people who know markets can switch on advanced tools. Every feature has a glossary entry. No leaderboards. Do not show the long-run price anchor to users | Advanced mode starts as a UI-only change; conditional orders (limit, stop-loss, take-profit) come after the closed beta. Paid tiers gate quantity and convenience, not the existence of a tool |
| 22 Nov 2026 | **Tickers identify clubs.** Each club's id is a ticker (e.g. ORL, KC), unique across all leagues; the city or club name is only a label | Removes the same-city problem (London, Manchester). The second league, the WSL, replicates the NWSL setup once the NWSL is running |
| 21 Nov 2026 | **Stripe** for future payments | Phase 6 only. Nothing payment-related is built before then |

### Conditions before any Stripe work
1. **Closed-loop currency.** Payment processors commonly prohibit virtual currency that can be resold, converted or taken out of the virtual world. FXD must never be convertible or transferable between users for value. I could not read Stripe's own wording on this, so confirm it directly with Stripe before building.
2. **Sponsor-funded prizes.** Stripe's FAQ groups games of skill or chance with cash prizes, and sweepstakes, under restricted activity. Free-to-enter, sponsor-funded prizes may still need approval. Ask Stripe before launching tournaments, and get legal advice.
3. **"Trading" language.** Stripe does not support some investment and financial services. Describe the product as a free-to-play game, not an investment product, everywhere (app, store pages, Stripe application).
4. **Mobile apps.** If you ever ship iOS or Android apps, in-app purchases normally have to go through Apple's and Google's billing, not Stripe. Web purchases are separate.
5. **Legal review** of terms, privacy and the virtual-currency rules before the first real payment.

## 7. Open decisions
- Data API: API-Football (the repo has a placeholder) or another provider? Needed by Phase 5, but pick before the Phase 2 schema is final
- Price model: keep random drift plus drivers, or move to event-only price changes?
- Account reset: do users keep their prototype holdings when the backend arrives?
- Branding: name, logo and domain
- WSL launch prerequisites: sourced valuations (the NWSL method may not fit), a 12-club position scale, and season labels like 2026-27. Several WSL clubs share a city, so tickers are the identifier; check trademark exposure for large clubs
