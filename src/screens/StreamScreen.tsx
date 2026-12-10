import { Newspaper, Play, Tv } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { Shell, ScreenHeader } from '../components/Shell';
import { Badge, ChangePill } from '../components/ui';
import { change24h, computePrice, formatPrice } from '../lib/pricing';

export function StreamScreen() {
  const { clubs, navigate } = useApp();

  return (
    <Shell>
      <ScreenHeader title="Stream" subtitle="Video, market tickers & news" />
      <div className="space-y-5 px-4 pt-4 pb-24">
        <section
          aria-label="Video stream"
          className="relative flex aspect-video flex-col items-center justify-center overflow-hidden rounded-3xl border border-ink-800 bg-gradient-to-br from-ink-900 via-ink-950 to-primary-950 px-6 text-center text-white shadow-card-lg"
        >
          <div className="absolute -left-12 -top-16 h-40 w-40 rounded-full bg-primary-500/20 blur-3xl" />
          <div className="absolute -bottom-20 -right-10 h-48 w-48 rounded-full bg-secondary-500/20 blur-3xl" />
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/10">
            <Play size={24} fill="currentColor" className="ml-1 text-white/90" aria-hidden="true" />
          </div>
          <p className="relative mt-3 font-display text-lg font-bold">Futfex Stream</p>
          <p className="relative mt-1 text-xs text-white/65">Video coverage is not available yet</p>
          <Badge className="absolute left-3 top-3 bg-black/30 text-white">Coming Soon</Badge>
        </section>

        <section aria-label="Market tickers">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold">Market tickers</h2>
            <button
              type="button"
              onClick={() => navigate('league-home')}
              className="tap text-xs font-semibold text-primary-600 dark:text-primary-400"
            >
              All clubs
            </button>
          </div>
          {clubs.length > 0 ? (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
              {clubs.map((club) => {
                const price = computePrice(club);
                const hasPrice = Number.isFinite(price) && price > 0;
                const change = club.priceHistory.length >= 2 ? change24h(club.priceHistory) : null;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => navigate('club-detail', { clubId: club.id, leagueId: club.leagueId })}
                    aria-label={`Open ${club.abbr}, ${club.city}`}
                    className="tap tap-scale card flex min-w-[145px] flex-col gap-1 p-3 text-left hover:border-primary-300 dark:hover:border-primary-700"
                  >
                    <span className="font-display text-sm font-extrabold">{club.abbr}</span>
                    <span className="truncate text-[11px] text-ink-400">{club.city}</span>
                    <span className="mt-1 flex items-center justify-between gap-2">
                      <span className="tabular text-xs font-bold">
                        {hasPrice ? `${formatPrice(price)} FXD` : 'n/a'}
                      </span>
                      {change === null ? (
                        <span className="text-[10px] text-ink-400">n/a</span>
                      ) : (
                        <ChangePill value={change} />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="card p-4 text-sm text-ink-500 dark:text-ink-400">
              Market tickers will appear when club data is available.
            </p>
          )}
        </section>

        <section aria-label="News">
          <h2 className="mb-2 flex items-center gap-2 font-display text-sm font-bold">
            <Newspaper size={16} className="text-ink-400" aria-hidden="true" />
            News
          </h2>
          <div className="card flex items-start gap-3 p-4">
            <Tv size={18} className="mt-0.5 shrink-0 text-ink-400" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">No stories to show yet</p>
              <p className="mt-1 text-xs text-ink-400">
                News updates will appear here when available.
              </p>
            </div>
          </div>
        </section>
      </div>
    </Shell>
  );
}
