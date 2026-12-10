import { useEffect, useState } from 'react';
import { Activity, RefreshCw, ShieldAlert, Users, Wallet } from 'lucide-react';
import { Shell, ScreenHeader } from '../components/Shell';
import { Badge, Button } from '../components/ui';
import { useApp } from '../state/AppContext';
import { useAuth } from '../state/AuthContext';
import { fetchAdminDashboard, type AdminDashboardData, type AdminDashboardPeriod } from '../data/adminDashboard';

const periods: AdminDashboardPeriod[] = ['24h', '7d', '30d'];

export function AdminDashboardScreen() {
  const { user, loading: authLoading } = useAuth();
  const { navigate } = useApp();
  const isAdmin = user?.app_metadata?.role === 'admin';
  const [period, setPeriod] = useState<AdminDashboardPeriod>('7d');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    setLoading(true);
    setError(null);
    fetchAdminDashboard(period)
      .then((result) => {
        if (active) setDashboard(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load the admin dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [isAdmin, period, refreshKey]);

  if (authLoading) {
    return <Shell><ScreenHeader title="Admin dashboard" /><p role="status" className="p-8 text-center text-sm text-ink-400">Checking access…</p></Shell>;
  }
  if (!user || !isAdmin) {
    return (
      <Shell>
        <ScreenHeader title="Admin dashboard" onBack={() => navigate('profile')} />
        <div className="px-4 pt-6">
          <section className="card p-5 text-center">
            <ShieldAlert size={28} className="mx-auto text-warning-500" aria-hidden="true" />
            <h2 className="mt-3 font-display font-bold">Admin access required</h2>
            <p className="mt-2 text-sm text-ink-500 dark:text-ink-400">
              Sign in with an account that has the server-assigned admin role to view market-wide aggregates.
            </p>
            <Button className="mt-4" onClick={() => navigate(user ? 'profile' : 'auth')}>
              {user ? 'Back to profile' : 'Sign in'}
            </Button>
          </section>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <ScreenHeader title="Admin dashboard" subtitle="Market activity and aggregate usage" onBack={() => navigate('profile')} />
      <div className="space-y-5 px-4 pt-4 pb-24">
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-1 rounded-xl bg-ink-100 p-1 dark:bg-ink-800" role="tablist" aria-label="Dashboard date range">
            {periods.map((option) => (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={period === option}
                onClick={() => setPeriod(option)}
                className={`tap rounded-lg px-3 py-1.5 text-xs font-semibold ${period === option ? 'bg-white text-primary-700 shadow-card dark:bg-ink-900 dark:text-primary-300' : 'text-ink-500'}`}
              >
                {option}
              </button>
            ))}
          </div>
          <Button size="sm" variant="outline" aria-label="Refresh dashboard" onClick={() => setRefreshKey((key) => key + 1)}>
            <RefreshCw size={15} />
          </Button>
        </div>

        {error && <p role="alert" className="rounded-xl bg-error-100 px-3 py-2 text-sm text-error-700 dark:bg-error-500/10 dark:text-error-400">{error}</p>}
        {loading && !dashboard ? (
          <p role="status" className="card p-6 text-center text-sm text-ink-400">Loading aggregate market data…</p>
        ) : dashboard ? (
          <>
            <section aria-label="Market overview" className="grid grid-cols-2 gap-2.5">
              <MetricCard label="Trades" value={dashboard.trades.total.toLocaleString()} icon={Activity} />
              <MetricCard label="Buy / sell" value={`${dashboard.trades.buys.toLocaleString()} / ${dashboard.trades.sells.toLocaleString()}`} icon={RefreshCw} />
              <MetricCard label="Buy volume" value={`${dashboard.trades.buyVolumeFxd.toLocaleString()} FXD`} icon={Wallet} />
              <MetricCard label="Sell volume" value={`${dashboard.trades.sellVolumeFxd.toLocaleString()} FXD`} icon={Wallet} />
              <MetricCard label="Shares traded" value={dashboard.trades.sharesTraded.toLocaleString()} icon={Activity} />
              <MetricCard label="Accounts" value={`${dashboard.accounts.total.toLocaleString()} · ${dashboard.accounts.emailVerified.toLocaleString()} verified`} icon={Users} />
            </section>

            <section className="card p-4" aria-label="Market movement">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold">Average market movement</h2>
                <Badge tone="neutral">% per bucket</Badge>
              </div>
              {dashboard.marketMovement.length > 1 ? (
                <MovementChart points={dashboard.marketMovement} />
              ) : (
                <p className="flex h-40 items-center justify-center text-center text-sm text-ink-400">
                  Market movement history will appear as price ticks accumulate.
                </p>
              )}
            </section>

            <section className="card p-4" aria-label="Most traded clubs">
              <h2 className="mb-3 font-display text-sm font-bold">Most traded clubs</h2>
              {dashboard.topClubs.length ? (
                <div className="space-y-3">
                  {dashboard.topClubs.map((club) => (
                    <div key={club.ticker} className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-bold">{club.ticker}</span>
                      <span className="text-xs text-ink-400">{club.tradeCount.toLocaleString()} trades</span>
                      <span className="tabular text-xs font-semibold">{club.volumeFxd.toLocaleString()} FXD</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-ink-400">No trades in this period.</p>}
            </section>

            <section className="card p-4" aria-label="Price order status">
              <h2 className="mb-3 font-display text-sm font-bold">Price orders</h2>
              <div className="grid grid-cols-2 gap-2">
                {dashboard.priceOrders.map((order) => (
                  <div key={order.status} className="rounded-xl bg-ink-50 p-3 dark:bg-ink-800/60">
                    <p className="text-[10px] uppercase text-ink-400">{order.status}</p>
                    <p className="mt-1 font-display text-lg font-bold tabular">{order.count.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="card p-4" aria-label="Feature interest">
              <h2 className="mb-1 font-display text-sm font-bold">Coming Soon interest</h2>
              <p className="mb-3 text-xs text-ink-400">Anonymous clicks; repeat clicks are included.</p>
              <div className="space-y-2">
                {dashboard.featureInterest.map((feature) => (
                  <div key={feature.featureKey} className="flex items-center justify-between gap-3 text-sm">
                    <span className="break-all">{feature.featureKey.replace(/_/g, ' ')}</span>
                    <span className="tabular font-bold">{feature.clickCount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </section>
            <p className="text-center text-[11px] text-ink-400">
              Updated {new Date(dashboard.generatedAt).toLocaleString()}. FXD is virtual game currency, not cash.
            </p>
          </>
        ) : !error ? (
          <p role="status" className="card p-6 text-center text-sm text-ink-400">No dashboard data available.</p>
        ) : null}
      </div>
    </Shell>
  );
}

function MetricCard({ label, value, icon: Icon }: {
  label: string;
  value: string;
  icon: typeof Activity;
}) {
  return (
    <div className="card min-w-0 p-3">
      <div className="flex items-center gap-1.5 text-[10px] uppercase text-ink-400">
        <Icon size={13} aria-hidden="true" />
        <span>{label}</span>
      </div>
      <p className="mt-2 break-words font-display text-base font-extrabold tabular">{value}</p>
    </div>
  );
}

function MovementChart({ points }: { points: AdminDashboardData['marketMovement'] }) {
  const width = 320;
  const height = 160;
  const padding = 12;
  const values = points.map((point) => point.averageChangePct);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const coords = values.map((value, index) => ({
    x: padding + index * ((width - padding * 2) / Math.max(1, values.length - 1)),
    y: height - padding - ((value - min) / span) * (height - padding * 2),
  }));
  const path = coords.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
  const zeroY = height - padding - ((0 - min) / span) * (height - padding * 2);

  return (
    <div>
      <svg role="img" aria-label="Average market percentage movement over the selected period" viewBox={`0 0 ${width} ${height}`} className="h-40 w-full">
        <line x1={padding} x2={width - padding} y1={zeroY} y2={zeroY} stroke="currentColor" className="text-ink-300 dark:text-ink-700" strokeDasharray="4 4" />
        <path d={path} fill="none" stroke="#8b5cf6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((point, index) => (
          <circle key={points[index].bucketAt} cx={point.x} cy={point.y} r="2.5" fill="#8b5cf6" />
        ))}
      </svg>
      <div className="flex justify-between text-[10px] text-ink-400">
        <span>{min.toFixed(2)}%</span>
        <span>{max.toFixed(2)}%</span>
      </div>
    </div>
  );
}
