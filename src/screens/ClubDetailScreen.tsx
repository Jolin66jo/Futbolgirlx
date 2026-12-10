// Club Detail — Overview tab (chart, shares bar, stadium, fixtures,
// valuation modal, BUY/SELL) + Analytics tab (5 reusable charts, Prompt 12).

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Info, MapPin, Calendar, Star, Flame, Building2, Users, GitCompare, BarChart3, TrendingDown, TrendingUp, BellRing } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { Shell, ScreenHeader } from '../components/Shell';
import { ClubLogo } from '../components/ClubLogo';
import { PriceChart } from '../components/PriceChart';
import { ProgressShareBar } from '../components/ProgressShareBar';
import { Button, Badge, ChangePill, InfoTip } from '../components/ui';
import { FooterNav } from '../components/BottomNav';
import { ValuationModal } from './ValuationModal';
import { TradeSheet } from './TradeSheet';
import { PriceOrderForm } from '../components/PriceOrderForm';
import { Sheet } from '../components/Sheet';
import { AnalyticsPanel } from '../components/Analytics';
import type { ClubAnalytics, TradeSide } from '../types';
import { computePrice, change24h, formatPrice } from '../lib/pricing';
import { dataService } from '../data';
import { HIDE_OFFICIAL_CLUB_NAMES } from '../config';
import { fetchPriceHistory, type PriceHistoryRange } from '../data/supabase';
import { useAuth } from '../state/AuthContext';

export function ClubDetailScreen() {
  const { selectedClubId, getClub, navigate, portfolio, watchlistIds, toggleWatchlist, uiMode } = useApp();
  const { user } = useAuth();
  const [valOpen, setValOpen] = useState(false);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [priceOrderOpen, setPriceOrderOpen] = useState(false);
  const [tradeSide, setTradeSide] = useState<TradeSide>('buy');
  const [tab, setTab] = useState<'overview' | 'analytics'>('overview');
  const [analytics, setAnalytics] = useState<ClubAnalytics | null>(null);
  const [historyRange, setHistoryRange] = useState<PriceHistoryRange>('1M');
  const [history, setHistory] = useState<{ t: number; p: number }[]>([]);
  const [dailyHistory, setDailyHistory] = useState<{ t: number; p: number }[]>([]);
  const [dailyHistoryError, setDailyHistoryError] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const club = selectedClubId ? getClub(selectedClubId) : undefined;

  useEffect(() => {
    if (selectedClubId) dataService.getAnalytics(selectedClubId).then(setAnalytics);
  }, [selectedClubId]);

  useEffect(() => {
    if (!selectedClubId) {
      setHistory([]);
      setHistoryLoading(false);
      return;
    }
    let active = true;
    setHistoryLoading(true);
    setHistoryError(null);
    fetchPriceHistory(selectedClubId, historyRange)
      .then((points) => {
        if (!active) return;
        setHistory(points);
      })
      .catch((error: unknown) => {
        if (active) setHistoryError(error instanceof Error ? error.message : 'Unable to load price history.');
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => { active = false; };
  }, [selectedClubId, historyRange]);

  useEffect(() => {
    if (!selectedClubId) {
      setDailyHistory([]);
      return;
    }
    let active = true;
    setDailyHistoryError(null);
    fetchPriceHistory(selectedClubId, '1D')
      .then((points) => {
        if (active) setDailyHistory(points);
      })
      .catch((error: unknown) => {
        if (active) setDailyHistoryError(error instanceof Error ? error.message : 'Unable to load 24-hour price history.');
      });
    return () => { active = false; };
  }, [selectedClubId]);

  if (!club) {
    return (
      <Shell>
        <ScreenHeader title="Club" onBack={() => navigate('league-home')} />
        <div className="p-8 text-center text-ink-400">Club not found.</div>
      </Shell>
    );
  }

  const price = computePrice(club);
  const ch = change24h(club.priceHistory);
  const holding = portfolio.holdings.find((h) => h.kind === 'club' && h.refId === club.id);

  const openTrade = (side: TradeSide) => { setTradeSide(side); setTradeOpen(true); };

  return (
    <Shell>
      <ScreenHeader
        title={club.abbr}
        subtitle={HIDE_OFFICIAL_CLUB_NAMES ? undefined : club.displayName}
        onBack={() => navigate('league-home')}
        right={
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                if (!user) void navigate('auth');
                else void toggleWatchlist(club.id);
              }}
              className={`tap tap-scale p-1.5 rounded-lg ${watchlistIds.includes(club.id) ? 'text-warning-500' : 'text-ink-500'} hover:bg-ink-100 dark:hover:bg-ink-800`}
              aria-label={watchlistIds.includes(club.id) ? 'Remove from watchlist' : 'Add to watchlist'}
              aria-pressed={watchlistIds.includes(club.id)}
            >
              <Star size={20} fill={watchlistIds.includes(club.id) ? 'currentColor' : 'none'} />
            </button>
            <button onClick={() => navigate('compare', { clubId: club.id })} className="tap tap-scale p-1.5 rounded-lg text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label="Compare clubs">
              <GitCompare size={20} />
            </button>
          </div>
        }
      />

      {/* tab switcher */}
      <div className="sticky top-14 z-20 bg-white/90 dark:bg-ink-950/90 backdrop-blur-lg px-4 pt-3 pb-2 border-b border-ink-100 dark:border-ink-800">
        <div className="flex gap-1 p-1 bg-ink-100 dark:bg-ink-800 rounded-xl">
          {(['overview', 'analytics'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`tap tap-scale flex-1 h-9 rounded-lg text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${tab === t ? 'bg-white dark:bg-ink-900 text-primary-600 dark:text-primary-400 shadow-card' : 'text-ink-500'}`}
            >
              {t === 'overview' ? <><MapPin size={14} /> Overview</> : <><BarChart3 size={14} /> Analytics</>}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-4 pb-32">
        {tab === 'overview' ? (
          <OverviewTab
            club={club}
            price={price}
            ch={ch}
            holding={holding}
            history={history}
            dailyHistory={dailyHistory}
            dailyHistoryError={dailyHistoryError}
            historyRange={historyRange}
            historyLoading={historyLoading}
            historyError={historyError}
            analytics={analytics}
            uiMode={uiMode}
            onHistoryRange={setHistoryRange}
            onValuation={() => setValOpen(true)}
          />
        ) : (
          <AnalyticsTab club={club} analytics={analytics} />
        )}
        <FooterNav />
      </div>

      {/* fixed BUY/SELL bar */}
      <div className="fixed bottom-16 inset-x-0 z-30 px-4 pb-2">
        <div className="mx-auto max-w-md grid grid-cols-3 gap-2">
          <Button variant="success" size="lg" block leftIcon={<ArrowUp size={18} />} onClick={() => openTrade('buy')} className="shadow-card-lg">
            Buy
          </Button>
          <Button variant="danger" size="lg" block leftIcon={<ArrowDown size={18} />} onClick={() => openTrade('sell')} disabled={!holding} className="shadow-card-lg">
            Sell
          </Button>
          <Button variant="outline" size="lg" block leftIcon={<BellRing size={18} />} onClick={() => setPriceOrderOpen(true)} className="shadow-card-lg" aria-label="Set price order">
            Order
          </Button>
        </div>
      </div>

      <Sheet open={priceOrderOpen} onClose={() => setPriceOrderOpen(false)} title={`Price order · ${club.abbr}`}>
        {user ? (
          <PriceOrderForm clubs={[club]} initialClubId={club.id} />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-ink-500 dark:text-ink-400">Sign in to create and manage price-trigger orders.</p>
            <Button block onClick={() => navigate('auth')}>Sign in</Button>
          </div>
        )}
      </Sheet>

      <ValuationModal
        open={valOpen}
        onClose={() => setValOpen(false)}
        source={club.valuationSource}
      />
      <TradeSheet open={tradeOpen} side={tradeSide} entity={club} onClose={() => setTradeOpen(false)} />
    </Shell>
  );
}

function OverviewTab({ club, price, ch, holding, history, dailyHistory, dailyHistoryError, historyRange, historyLoading, historyError, analytics, uiMode, onHistoryRange, onValuation }: {
  club: ReturnType<typeof useApp>['clubs'][number];
  price: number; ch: number; holding: ReturnType<typeof useApp>['portfolio']['holdings'][number] | undefined;
  history: { t: number; p: number }[];
  dailyHistory: { t: number; p: number }[];
  dailyHistoryError: string | null;
  historyRange: PriceHistoryRange;
  historyLoading: boolean;
  historyError: string | null;
  analytics: ClubAnalytics | null;
  uiMode: 'simple' | 'advanced';
  onHistoryRange: (range: PriceHistoryRange) => void;
  onValuation: () => void;
}) {
  const dailyPrices = dailyHistory.map((point) => point.p);
  const dayStart = dailyPrices[0];
  const dayChange = dayStart !== undefined ? price - dayStart : null;
  const liveDailyPrices = dayStart === undefined ? [] : [...dailyPrices, price];
  const seasonPositions = analytics?.leaguePositions ?? [];

  return (
    <>
      {/* hero price card */}
      <div
        className="rounded-3xl p-5 text-white relative overflow-hidden shadow-card"
        style={{ background: `linear-gradient(135deg, ${club.brandColor} 0%, ${club.brandColor2} 100%)` }}
      >
        <div className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-start justify-between">
          <div className="flex items-center gap-2">
            <ClubLogo abbr={club.abbr} color="#ffffff" color2="#ffffff" size={40} />
            <div>
              <p className="font-display font-extrabold text-xl leading-tight">{club.abbr}</p>
              {!HIDE_OFFICIAL_CLUB_NAMES && <p className="text-xs text-white/70">{club.displayName}</p>}
              <p className="text-xs text-white/80 flex items-center gap-1"><MapPin size={11} /> {club.city}</p>
            </div>
          </div>
          {holding && <Badge className="bg-white/20 text-white">{holding.shares} owned</Badge>}
        </div>
        <div className="relative mt-5 flex items-end justify-between">
          <div>
            <p className="text-xs text-white/80 uppercase tracking-wide font-semibold">Share price</p>
            <p className="font-display font-extrabold text-4xl tabular mt-0.5">${formatPrice(price)}</p>
            <p className="mt-1 text-xs text-white/75">{club.valuationSource ?? 'Futfex valuation'}</p>
          </div>
          <ChangePill value={ch} className="bg-white/20 text-white" />
        </div>
      </div>

      {/* stadium / club info */}
      <div className="grid grid-cols-2 gap-3 mt-3">
        <InfoTile icon={Building2} label="Stadium" value={club.stadium || 'n/a'} sub={club.stadiumCapacityLabel ?? (club.stadiumCapacity != null ? `${club.stadiumCapacity.toLocaleString()} cap` : 'n/a')} />
        <InfoTile icon={MapPin} label="Address" value={club.stadiumAddress || 'n/a'} sub={club.foundedYear != null ? `Est. ${club.foundedYear}` : 'n/a'} />
        <InfoTile icon={Users} label="Avg attendance" value={club.avgAttendance != null ? club.avgAttendance.toLocaleString() : 'n/a'} sub={club.stadiumCapacity != null && club.avgAttendance != null ? `capacity ${Math.round((club.avgAttendance / club.stadiumCapacity) * 100)}%` : 'n/a'} />
        <InfoTile icon={Calendar} label="Sponsor" value={club.sponsor || 'n/a'} sub="Shirt sponsor" />
        <div className="col-span-2 space-y-3">
          <InfoTile icon={Users} label="City Pop" value={club.cityPopulation?.toLocaleString('en-US') ?? 'n/a'} />
          <InfoTile icon={Users} label="Stadium city pop." value={club.stadiumCityPopulation?.toLocaleString('en-US') ?? 'n/a'} />
        </div>
      </div>
      {club.statusNote && (
        <div className="card mt-3 p-3.5">
          <p className="text-[10px] uppercase font-semibold tracking-wide text-ink-400 mb-1">Status note</p>
          <p className="text-xs leading-relaxed text-ink-600 dark:text-ink-300">{club.statusNote}</p>
        </div>
      )}
      {(club.alternateStadiums?.length || club.secondaryStadiums?.length) ? (
        <div className="card mt-3 p-3.5 space-y-2">
          {club.alternateStadiums?.length ? (
            <div>
              <p className="text-[10px] uppercase font-semibold tracking-wide text-ink-400 mb-1">High-capacity alternate venues</p>
              <p className="text-xs leading-relaxed text-ink-600 dark:text-ink-300">
                {club.alternateStadiums.join(' · ')}
              </p>
            </div>
          ) : null}
          {club.secondaryStadiums?.length ? (
            <div>
              <p className="text-[10px] uppercase font-semibold tracking-wide text-ink-400 mb-1">Secondary grounds</p>
              <p className="text-xs leading-relaxed text-ink-600 dark:text-ink-300">
                {club.secondaryStadiums.join(' · ')}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* price chart */}
      <div className="card mt-4 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-sm">Price history</h2>
        </div>
        <div className="flex gap-1 mb-3 overflow-x-auto" role="tablist" aria-label="Price history range">
          {(['1D', '1W', '1M', '3M', 'ALL'] as PriceHistoryRange[]).map((range) => (
            <button
              key={range}
              role="tab"
              aria-selected={historyRange === range}
              onClick={() => onHistoryRange(range)}
              className={`tap tap-scale min-w-10 px-2 h-8 rounded-lg text-xs font-semibold ${historyRange === range ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300' : 'text-ink-500 dark:text-ink-400'}`}
            >
              {range === 'ALL' ? 'All' : range}
            </button>
          ))}
        </div>
        {historyLoading ? (
          <p role="status" className="h-[180px] flex items-center justify-center text-sm text-ink-400">Loading price history…</p>
        ) : historyError ? (
          <p role="alert" className="h-[180px] flex items-center justify-center text-sm text-error-600">{historyError}</p>
        ) : history.length === 0 ? (
          <p className="h-[180px] flex items-center justify-center text-center text-sm text-ink-400">
            History builds over time
          </p>
        ) : (
          (() => {
            const liveHistory = historyRange === '1D' && Number.isFinite(club.currentPrice)
              ? [...history, { t: Date.now(), p: Number(club.currentPrice) }]
              : history;
            const prices = liveHistory.map((point) => point.p);
            const first = prices[0];
            const last = prices[prices.length - 1];
            const absolute = last - first;
            const percent = first !== 0 ? (absolute / first) * 100 : 0;
            const up = absolute >= 0;
            return (
              <>
                {uiMode === 'advanced' && <div className="grid grid-cols-3 gap-2 mb-2">
                  <div>
                    <p className="text-[10px] uppercase text-ink-400">Change</p>
                    <p className={`text-sm font-bold ${up ? 'text-success-600' : 'text-error-600'}`}>{absolute >= 0 ? '+' : ''}${formatPrice(absolute)} ({percent >= 0 ? '+' : ''}{percent.toFixed(2)}%)</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-ink-400">Range low</p>
                    <p className="text-sm font-bold tabular">${formatPrice(Math.min(...prices))}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-ink-400">Range high</p>
                    <p className="text-sm font-bold tabular">${formatPrice(Math.max(...prices))}</p>
                  </div>
                </div>}
                <PriceChart data={liveHistory} color={up ? '#10b981' : '#ef4444'} height={180} />
              </>
            );
          })()
        )}
      </div>

      {uiMode === 'advanced' && (
        <>
          <div className="card mt-3 p-4">
            <h2 className="font-display font-bold text-sm mb-3">24-hour market detail</h2>
            {dailyHistoryError ? (
              <p role="alert" className="text-xs text-error-600">{dailyHistoryError}</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <InfoTile icon={TrendingUp} label="24h high" value={liveDailyPrices.length ? `$${formatPrice(Math.max(...liveDailyPrices))}` : 'n/a'} />
                <InfoTile icon={TrendingDown} label="24h low" value={liveDailyPrices.length ? `$${formatPrice(Math.min(...liveDailyPrices))}` : 'n/a'} />
                <InfoTile
                  icon={BarChart3}
                  label="24h change"
                  value={dayChange === null ? 'n/a' : `${dayChange >= 0 ? '+' : ''}$${formatPrice(dayChange)}`}
                  sub={dayChange !== null && dayStart !== 0 ? `${dayChange >= 0 ? '+' : ''}${((dayChange / dayStart) * 100).toFixed(2)}%` : undefined}
                />
              </div>
            )}
          </div>
          <div className="card mt-3 p-4">
            <h2 className="font-display font-bold text-sm mb-3">Season finishing positions</h2>
            {seasonPositions.length ? (
              <div className="space-y-2">
                {seasonPositions.map(({ season, position }) => (
                  <div key={season} className="flex items-center justify-between text-sm">
                    <span className="text-ink-500 dark:text-ink-400">{season}</span>
                    <span className="font-semibold">Position {position}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-400">n/a</p>
            )}
          </div>
        </>
      )}

      {/* shares available */}
      <div className="card mt-4 p-4">
        <ProgressShareBar available={club.sharesAvailable} total={club.totalShares} />
      </div>
      <div className="card mt-2 p-4">
        <p className="text-sm font-semibold">
          Held by players: {(club.sharesHeld ?? 0).toLocaleString()} shares
        </p>
        <p className="mt-1 flex items-center gap-1 text-xs text-ink-500 dark:text-ink-400">
          {club.totalShares > 0 ? (((club.sharesHeld ?? 0) / club.totalShares) * 100).toFixed(1) : '0.0'}% of float
          <InfoTip id="float" />
        </p>
      </div>

      {/* valuation link */}
      <button onClick={onValuation} className="tap tap-scale mt-4 w-full card p-4 flex items-center gap-3 hover:border-primary-300 dark:hover:border-primary-700 text-left">
        <div className="w-10 h-10 rounded-xl bg-grad-brand-soft flex items-center justify-center text-primary-600 dark:text-primary-400">
          <Info size={18} />
        </div>
        <div className="flex-1">
          <p className="font-semibold text-sm">How is this valued?</p>
          <p className="text-xs text-ink-400">Valuation source, league position & player demand</p>
        </div>
        <span className="text-ink-400">›</span>
      </button>

      {/* buzz */}
      <div className="card mt-4 p-4 flex items-center gap-3">
        <Flame size={20} className="text-accent-500" />
        <div className="flex-1">
          <p className="text-xs text-ink-400 uppercase font-semibold tracking-wide">Fan buzz index</p>
          <div className="mt-1 h-2 rounded-full bg-ink-100 dark:bg-ink-800 overflow-hidden">
            <div className="h-full bg-grad-brand" style={{ width: `${club.buzz}%` }} />
          </div>
        </div>
        <span className="font-display font-extrabold text-lg tabular">{club.buzz}</span>
      </div>

      {/* fixtures */}
      <section className="mt-5">
        <h2 className="font-display font-bold text-sm flex items-center gap-2 mb-2.5">
          <Calendar size={15} className="text-ink-400" /> Upcoming fixtures
        </h2>
        <div className="space-y-2">
          {club.fixtures.map((f) => (
            <div key={f.id} className="card p-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-ink-100 dark:bg-ink-800 flex flex-col items-center justify-center shrink-0">
                <span className="text-[10px] font-bold text-ink-400 uppercase">{new Date(f.date).toLocaleDateString('en-US', { month: 'short' })}</span>
                <span className="font-display font-extrabold text-sm leading-none">{new Date(f.date).getDate()}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{f.home ? 'vs' : '@'} {f.opponent}</p>
                <p className="text-xs text-ink-400">{f.competition} · {f.home ? 'Home' : 'Away'}</p>
              </div>
              <Badge tone={f.home ? 'brand' : 'sky'}>{f.home ? 'H' : 'A'}</Badge>
            </div>
          ))}
        </div>
      </section>

    </>
  );
}

function AnalyticsTab({ club, analytics }: { club: ReturnType<typeof useApp>['clubs'][number]; analytics: ClubAnalytics | null }) {
  if (!analytics) return <div className="card p-8 text-center text-sm text-ink-400">Loading analytics…</div>;
  return (
    <>
      <p className="text-xs text-ink-500 dark:text-ink-400 mb-3">
        Five-year trends for <span className="font-semibold">{club.shortName}</span>. Historical data is mock for now — the backfill script (Prompt 11) will populate real API-Football + Wikipedia data with provenance.
      </p>
      <AnalyticsPanel analytics={analytics} />
    </>
  );
}

function InfoTile({ icon: Icon, label, value, sub }: { icon: typeof MapPin; label: string; value: string; sub?: string }) {
  return (
    <div className="card p-3">
      <div className="flex items-center gap-1.5 text-ink-400 mb-1">
        <Icon size={12} />
        <span className="text-[10px] uppercase font-semibold tracking-wide">{label}</span>
      </div>
      <p className="font-semibold text-[13px] leading-tight">{value}</p>
      {sub && <p className="text-[11px] text-ink-400 mt-0.5">{sub}</p>}
    </div>
  );
}
