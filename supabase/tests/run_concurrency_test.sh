#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."

if npx supabase status >/dev/null 2>&1; then
  npx supabase db reset >/tmp/futbolx-db-reset.log
else
  npx supabase start >/tmp/futbolx-db-reset.log
  npx supabase db reset >>/tmp/futbolx-db-reset.log
fi

CONTAINER=$(docker ps --format '{{.Names}}' | grep -E '(^|_)db(_|$)|database' | head -n 1)
if [ -z "$CONTAINER" ]; then
  echo "No running Supabase database container found." >&2
  exit 1
fi

docker exec -i "$CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 <<'SQL'
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000001', 'security-a@test.local', now()),
  ('00000000-0000-0000-0000-000000000002', 'security-b@test.local', now())
on conflict (id) do nothing;
SQL

docker cp supabase/tests/concurrency_a.sql "$CONTAINER:/tmp/concurrency_a.sql"
docker cp supabase/tests/concurrency_b.sql "$CONTAINER:/tmp/concurrency_b.sql"

docker exec "$CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f /tmp/concurrency_a.sql >/tmp/concurrency_a.out 2>&1 &
PID_A=$!
docker exec "$CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -f /tmp/concurrency_b.sql >/tmp/concurrency_b.out 2>&1 &
PID_B=$!

wait "$PID_A"
wait "$PID_B"

cat /tmp/futbolx-db-reset.log
echo "=== concurrency A ==="
cat /tmp/concurrency_a.out
echo "=== concurrency B ==="
cat /tmp/concurrency_b.out

DEADLOCK_ERRORS=$(cat /tmp/concurrency_a.out /tmp/concurrency_b.out | grep -ci 'deadlock' || true)
echo "=== deadlock check ==="
echo "deadlock errors: $DEADLOCK_ERRORS"

docker exec -i "$CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 <<'SQL'
select 'wallet reconciliation differences (expect 0)' as check,
       count(*) as rows
from public.wallet_reconciliation
where difference != 0;

select 'trade count (expect 400)' as check, count(*) as rows
from public.trades;

select 'A holding qty' as check, qty
from public.holdings
where user_id = '00000000-0000-0000-0000-000000000001'
  and club_id = 'KC';

select 'B holding qty' as check, qty
from public.holdings
where user_id = '00000000-0000-0000-0000-000000000002'
  and club_id = 'KC';

select 'shares_held reconciliation after 400 concurrent buys (expect 0)' as check,
       count(*) as clubs_with_mismatched_shares_held
from public.clubs c
where c.shares_held <> coalesce((
  select sum(h.qty) from public.holdings h where h.club_id = c.id
), 0);
SQL
