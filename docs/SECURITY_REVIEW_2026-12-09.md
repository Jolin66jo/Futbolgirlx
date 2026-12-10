# Security Review Summary - 2026-12-09

This summary records the read-only hosted-Supabase findings shared on 2026-12-09 and the local remediation completed afterward.

## Findings

| # | Severity | Area | Result | Confidence |
|---|----------|------|--------|------------|
| 1 | MEDIUM | `execute_trade` email verification | The hosted function check could not be independently confirmed by the assistant. The local migration requiring `auth.users.email_confirmed_at` is present and passed local verified/unverified trading tests. | 9/10 |
| 2 | LOW | Public `clubs` table access | The local restrictive migration revokes table-level public access and grants only approved market columns. It excludes `name`, `data`, and `valuation_confidence`. Local reset and SQL regression checks pass. | 10/10 |
| 3 | LOW | Production bundle names | The strict bundle check found official club/player names before remediation. Player and club name fields were removed from client mock data, and the strict production bundle check now passes. Stadium names remain allowed. | 10/10 |

## Local remediation

- Added `supabase/migrations/20261209000002_restrict_public_club_name.sql`.
- Updated `supabase/tests/security_and_concurrency.sql` to verify:
  - anonymous and authenticated users cannot read `clubs.name`;
  - anonymous and authenticated users cannot read `clubs.data`;
  - anonymous users cannot read `valuation_confidence`;
  - approved `clubs.display_name` access remains available.
- Updated frontend club queries to exclude `name`, `data`, and confidence fields.
- Removed NWSL player records and official NWSL club names from client mock data.
- Sanitized all client league mock name fields to ticker or `n/a` values.
- Kept stadium names unchanged.
- Updated official-name tests and the strict bundle scanner.

## Validation

- `npm run typecheck`: passed.
- `npm run lint`: passed with one existing Fast Refresh warning in `src/state/AppContext.tsx:669`.
- `npm test`: passed, 92 tests across 14 files.
- `npm run build`: passed.
- `npm run check:names`: passed; 117 official names checked.
- `npm run check:names -- --strict`: passed; 193 official names checked in public, dist, and index.html.
- Scanner unit tests: passed, 2 tests.
- Local Supabase reset: passed through migration `20261209000002_restrict_public_club_name.sql`.
- Standalone SQL tests: passed.
- Concurrency suite: passed with 0 deadlocks, 400 trades, 0 wallet reconciliation differences, and 0 shares-held mismatches.

## Hosted status

The assistant did not apply hosted migrations or access hosted credentials. The owner must apply migrations `20261209000001_require_verified_trade_accounts.sql` and `20261209000002_restrict_public_club_name.sql` manually, in timestamp order, only after local validation.
