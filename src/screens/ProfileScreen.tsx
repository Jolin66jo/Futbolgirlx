import { useEffect, useState, type FormEvent } from 'react';
import { Download, KeyRound, LogOut, MailCheck, Settings, Wallet, Star, TrendingUp, UserRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../state/AuthContext';
import { useApp } from '../state/AppContext';
import { Shell, ScreenHeader } from '../components/Shell';
import { Button, Badge, ChangePill } from '../components/ui';
import { ClubLogo } from '../components/ClubLogo';
import { PriceChart } from '../components/PriceChart';
import { FooterNav } from '../components/BottomNav';
import {
  changePassword,
  exportMyTradesCsv,
  fetchMyTrades,
  fetchPortfolioHistory,
  fetchProfile,
  fetchStartingCash,
  listWatchlist,
  updateDisplayName,
  validateDisplayName,
  type PortfolioHistoryRange,
} from '../data/supabase';
import type { TradeRecord } from '../types';
import { UiModeControl } from '../components/UiModeControl';
import { formatPrice } from '../lib/pricing';
import { PriceOrderManager } from '../components/PriceOrderManager';

export function ProfileScreen() {
  const { user, displayName, signOut } = useAuth();
  const { navigate, portfolio, clubs, getClub, marketSpread, dark, toggleDark, uiMode, setUiMode, toggleWatchlist, portfolioLoading, portfolioError, refreshPortfolio } = useApp();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joinedAt, setJoinedAt] = useState<string | null>(null);
  const [localDisplayName, setLocalDisplayName] = useState(displayName ?? '');
  const [editingName, setEditingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [startingCash, setStartingCash] = useState<number | null>(null);
  const [historyRange, setHistoryRange] = useState<PortfolioHistoryRange>('1M');
  const [history, setHistory] = useState<{ t: number; p: number }[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [watchlistIds, setWatchlistIds] = useState<string[]>([]);
  const [trades, setTrades] = useState<TradeRecord[]>([]);
  const [tradeCount, setTradeCount] = useState(0);
  const [tradePage, setTradePage] = useState(1);
  const [tradeSide, setTradeSide] = useState<'All' | 'buy' | 'sell'>('All');
  const [tradeClub, setTradeClub] = useState('');
  const [tradeLoading, setTradeLoading] = useState(false);
  const [tradeError, setTradeError] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([fetchProfile(), fetchStartingCash(), listWatchlist()])
      .then(([profile, cash, ids]) => {
        if (!active) return;
        setJoinedAt(profile?.created_at ?? user.created_at);
        setLocalDisplayName(profile?.display_name ?? displayName ?? '');
        setStartingCash(cash);
        setWatchlistIds(ids);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load your profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user, displayName]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setHistoryLoading(true);
    setHistoryError(null);
    fetchPortfolioHistory(historyRange)
      .then((points) => {
        if (active) setHistory(points.map((point) => ({ t: Date.parse(point.taken_at), p: point.net_worth })).filter((point) => Number.isFinite(point.t)));
      })
      .catch((loadError: unknown) => {
        if (active) setHistoryError(loadError instanceof Error ? loadError.message : 'Unable to load portfolio history.');
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => { active = false; };
  }, [user, historyRange]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setTradeLoading(true);
    setTradeError(null);
    fetchMyTrades({ side: tradeSide, club: tradeClub || undefined, page: tradePage })
      .then((result) => {
        if (!active) return;
        setTrades(result.rows);
        setTradeCount(result.count);
      })
      .catch((loadError: unknown) => {
        if (active) setTradeError(loadError instanceof Error ? loadError.message : 'Unable to load your trades.');
      })
      .finally(() => {
        if (active) setTradeLoading(false);
      });
    return () => { active = false; };
  }, [user, tradeSide, tradeClub, tradePage]);

  if (!user) {
    return (
      <Shell>
        <ScreenHeader title="Profile" onBack={() => navigate('landing')} />
        <div className="px-4 pt-6 pb-24">
          <section className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-grad-brand text-white flex items-center justify-center">
                <UserRound size={25} />
              </div>
              <div>
                <p className="font-display font-bold text-lg">Guest profile</p>
                <p className="text-xs text-ink-500 dark:text-ink-400">Browsing Futfex without an account</p>
              </div>
            </div>
            <p className="text-sm text-ink-500 dark:text-ink-400 mt-4 mb-5">
              Your profile is visible. Sign in or create an account to save a display name and access your private portfolio, watchlist, and activity.
            </p>
            <Button block onClick={() => navigate('auth')}>Sign in or create account</Button>
          </section>
          <p className="mt-4 text-center text-xs text-ink-400">Futfex is a free-to-play game using virtual currency.</p>
          <FooterNav />
        </div>
      </Shell>
    );
  }

  if (loading || portfolioLoading) {
    return (
      <Shell>
        <ScreenHeader title="Profile" onBack={() => navigate('landing')} />
        <p role="status" className="p-8 text-center text-sm text-ink-400">Loading your profile…</p>
      </Shell>
    );
  }

  if (error || portfolioError) {
    return (
      <Shell>
        <ScreenHeader title="Profile" onBack={() => navigate('landing')} />
        <div className="p-8 text-center">
          <p role="alert" className="text-sm text-error-600">{error ?? portfolioError}</p>
          <Button size="sm" className="mt-4" onClick={() => { void refreshPortfolio(); setLoading(true); }}>Retry</Button>
        </div>
      </Shell>
    );
  }

  const rows = portfolio.holdings.filter((holding) => holding.kind === 'club').map((holding) => {
    const club = getClub(holding.refId);
    if (!club) return null;
    const bid = marketSpread != null ? Number(club.currentPrice ?? club.basePrice) * (1 - marketSpread / 2) : Number(club.currentPrice ?? club.basePrice);
    const value = bid * holding.shares;
    const cost = holding.avgBuyPrice * holding.shares;
    const unrealizedPct = cost > 0 ? ((value - cost) / cost) * 100 : 0;
    return { club, holding, bid, value, unrealizedPct };
  }).filter((row): row is NonNullable<typeof row> => row != null);
  const holdingsValue = rows.reduce((sum, row) => sum + row.value, 0);
  const netWorth = portfolio.cash + holdingsValue;
  const performance = startingCash && startingCash > 0 ? (netWorth / startingCash) - 1 : 0;
  const topHoldings = [...rows].sort((a, b) => b.value - a.value).slice(0, 5);
  const best = [...rows].sort((a, b) => b.unrealizedPct - a.unrealizedPct)[0];
  const worst = [...rows].sort((a, b) => a.unrealizedPct - b.unrealizedPct)[0];
  const initials = (localDisplayName || user.email || 'T')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  async function saveName(event: FormEvent) {
    event.preventDefault();
    setNameError(null);
    const validationError = validateDisplayName(localDisplayName);
    if (validationError) {
      setNameError(validationError);
      return;
    }
    try {
      const saved = await updateDisplayName(localDisplayName);
      setLocalDisplayName(saved);
      setEditingName(false);
    } catch (saveError) {
      setNameError(saveError instanceof Error ? saveError.message : 'Unable to update your display name.');
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordMessage(null);
    try {
      await changePassword(newPassword);
      setNewPassword('');
      setPasswordMessage('Password updated.');
    } catch (saveError) {
      setPasswordError(saveError instanceof Error ? saveError.message : 'Unable to change your password.');
    }
  }

  async function logout() {
    await signOut();
    navigate('landing');
  }

  const tradePages = Math.max(1, Math.ceil(tradeCount / 20));

  return (
    <Shell>
      <ScreenHeader title="Profile" onBack={() => navigate('landing')} />
      <div className="px-4 pt-4 pb-24">
        <section className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-grad-brand text-white flex items-center justify-center font-display font-extrabold text-lg">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              {editingName ? (
                <form onSubmit={saveName} className="flex gap-2">
                  <input
                    value={localDisplayName}
                    onChange={(event) => setLocalDisplayName(event.target.value)}
                    className="min-w-0 flex-1 h-10 px-3 rounded-lg bg-ink-100 dark:bg-ink-800 text-sm"
                    aria-label="Display name"
                  />
                  <Button size="sm" type="submit">Save</Button>
                </form>
              ) : (
                <button className="tap text-left" onClick={() => setEditingName(true)} aria-label="Edit display name">
                  <p className="font-display font-extrabold text-lg">{localDisplayName || 'Trader'}</p>
                  <p className="text-xs text-primary-600 dark:text-primary-400">Tap to edit</p>
                </button>
              )}
              {nameError && <p role="alert" className="text-xs text-error-600 mt-1">{nameError}</p>}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-ink-500 dark:text-ink-400">
            <span>Joined {joinedAt ? new Date(joinedAt).toLocaleDateString() : 'recently'}</span>
            {user.email_confirmed_at && (
              <Badge tone="success"><span className="inline-flex items-center gap-1"><MailCheck size={11} /> Email verified</span></Badge>
            )}
          </div>
        </section>

        {user.app_metadata?.role === 'admin' && (
          <Button
            className="mt-4"
            block
            variant="outline"
            leftIcon={<ShieldCheck size={16} />}
            onClick={() => navigate('admin-dashboard')}
          >
            Admin dashboard
          </Button>
        )}

        <section className="mt-4">
          <h2 className="font-display font-bold text-sm mb-2.5 flex items-center gap-2"><Wallet size={15} /> Portfolio snapshot</h2>
          <div className="rounded-2xl p-4 bg-grad-brand text-white">
            <p className="text-xs text-white/80 uppercase">Net worth</p>
            <p className="font-display font-extrabold text-3xl tabular">${netWorth.toFixed(2)}</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div><p className="text-white/70">Cash</p><p className="font-bold tabular">${portfolio.cash.toFixed(2)}</p></div>
              <div><p className="text-white/70">Clubs held</p><p className="font-bold">{rows.length}</p></div>
              <div><p className="text-white/70">Return</p><p className="font-bold tabular">{performance >= 0 ? '+' : ''}{(performance * 100).toFixed(2)}%</p></div>
            </div>
          </div>
          {topHoldings.length > 0 ? (
            <div className="card mt-3 divide-y divide-ink-100 dark:divide-ink-800">
              {topHoldings.map((row) => (
                <button key={row.club.id} onClick={() => navigate('club-detail', { clubId: row.club.id })} className="w-full px-3 py-3 flex items-center gap-3 text-left">
                  <ClubLogo abbr={row.club.abbr} color={row.club.brandColor} color2={row.club.brandColor2} size={38} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">{row.club.abbr}</p>
                    <p className="text-xs text-ink-400">{row.club.displayName} · {row.holding.shares} shares</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm tabular">${row.value.toFixed(2)}</p>
                    <ChangePill value={row.unrealizedPct} />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="card mt-3 p-5 text-center text-sm text-ink-400">No holdings yet.</div>
          )}
        </section>

        <PriceOrderManager clubs={clubs} />

        <section className="mt-5">
          <h2 className="font-display font-bold text-sm mb-2.5 flex items-center gap-2"><TrendingUp size={15} /> Performance</h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="card p-3"><p className="text-[10px] uppercase text-ink-400">Best holding</p><p className="font-bold text-sm">{best ? `${best.club.abbr} ${best.unrealizedPct >= 0 ? '+' : ''}${best.unrealizedPct.toFixed(2)}%` : 'No holding'}</p></div>
            <div className="card p-3"><p className="text-[10px] uppercase text-ink-400">Worst holding</p><p className="font-bold text-sm">{worst ? `${worst.club.abbr} ${worst.unrealizedPct >= 0 ? '+' : ''}${worst.unrealizedPct.toFixed(2)}%` : 'No holding'}</p></div>
          </div>
          <div className="card mt-3 p-4">
            <div className="flex gap-1 mb-3" role="tablist" aria-label="Portfolio history range">
              {(['1W', '1M', '3M', 'ALL'] as PortfolioHistoryRange[]).map((range) => (
                <button key={range} role="tab" aria-selected={historyRange === range} onClick={() => setHistoryRange(range)} className={`tap h-8 px-3 rounded-lg text-xs font-semibold ${historyRange === range ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300' : 'text-ink-500'}`}>
                  {range === 'ALL' ? 'All' : range}
                </button>
              ))}
            </div>
            {historyLoading ? (
              <p role="status" className="h-[180px] flex items-center justify-center text-sm text-ink-400">Loading portfolio history…</p>
            ) : historyError ? (
              <p role="alert" className="h-[180px] flex items-center justify-center text-sm text-error-600">{historyError}</p>
            ) : history.length < 2 ? (
              <p className="h-[180px] flex items-center justify-center text-center text-sm text-ink-400">History builds over time</p>
            ) : (
              <PriceChart data={history} color="#8b5cf6" height={180} />
            )}
          </div>
        </section>

        <section className="mt-5">
          <h2 className="font-display font-bold text-sm mb-2.5 flex items-center gap-2"><Star size={15} /> Watchlist</h2>
          {watchlistIds.length === 0 ? (
            <div className="card p-5 text-center text-sm text-ink-400">No clubs in your watchlist yet.</div>
          ) : (
            <div className="card divide-y divide-ink-100 dark:divide-ink-800">
              {watchlistIds.map((id) => {
                const club = getClub(id);
                if (!club) return null;
                const change = club.priceHistory.length > 1
                  ? ((club.currentPrice! - club.priceHistory[0].p) / club.priceHistory[0].p) * 100
                  : 0;
                return (
                  <div key={id} className="px-3 py-3 flex items-center gap-3">
                    <ClubLogo abbr={club.abbr} color={club.brandColor} color2={club.brandColor2} size={38} />
                    <button className="flex-1 min-w-0 text-left" onClick={() => navigate('club-detail', { clubId: club.id })}>
                      <p className="font-semibold text-sm">{club.abbr}</p>
                      <p className="text-xs text-ink-400 truncate">{club.displayName}</p>
                    </button>
                    <div className="text-right">
                      <p className="font-bold text-sm tabular">${formatPrice(club.currentPrice ?? club.basePrice)}</p>
                      <ChangePill value={change} />
                    </div>
                    <button onClick={() => void toggleWatchlist(id)} className="tap p-2 text-warning-500" aria-label={`Remove ${club.abbr} from watchlist`}><Star size={17} fill="currentColor" /></button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-5">
          <h2 className="font-display font-bold text-sm mb-2.5">Activity</h2>
          <div className="flex flex-wrap gap-2 mb-2">
            {(['All', 'buy', 'sell'] as const).map((side) => (
              <button key={side} onClick={() => { setTradePage(1); setTradeSide(side); }} className={`tap h-8 px-3 rounded-lg text-xs font-semibold ${tradeSide === side ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300' : 'text-ink-500'}`}>
                {side === 'All' ? 'All' : side === 'buy' ? 'Buys' : 'Sells'}
              </button>
            ))}
            <select value={tradeClub} onChange={(event) => { setTradePage(1); setTradeClub(event.target.value); }} className="h-8 px-2 rounded-lg bg-ink-100 dark:bg-ink-800 text-xs" aria-label="Filter club">
              <option value="">All clubs</option>
              {[...new Set(trades.map((trade) => trade.club_id))].map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
          </div>
          {tradeLoading ? (
            <p role="status" className="card p-5 text-center text-sm text-ink-400">Loading trades…</p>
          ) : tradeError ? (
            <p role="alert" className="card p-5 text-center text-sm text-error-600">{tradeError}</p>
          ) : trades.length === 0 ? (
            <p className="card p-5 text-center text-sm text-ink-400">No trades yet.</p>
          ) : (
            <div className="card divide-y divide-ink-100 dark:divide-ink-800">
              {trades.map((trade) => (
                <div key={trade.id} className="px-3 py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold">{trade.side === 'buy' ? 'Bought' : 'Sold'} {trade.qty} {trade.club_id}</p>
                    <p className="text-xs text-ink-400">{new Date(trade.created_at).toLocaleString()}</p>
                  </div>
                  <div className="text-right"><p className="font-bold tabular">${Number(trade.total).toFixed(2)}</p><p className="text-xs text-ink-400">@ ${formatPrice(Number(trade.price))}</p></div>
                </div>
              ))}
            </div>
          )}
          {tradeCount > 20 && (
            <div className="mt-3 flex justify-between items-center text-xs">
              <Button size="sm" variant="outline" disabled={tradePage <= 1} onClick={() => setTradePage((page) => Math.max(1, page - 1))}>Previous</Button>
              <span className="text-ink-400">Page {tradePage} of {tradePages}</span>
              <Button size="sm" variant="outline" disabled={tradePage >= tradePages} onClick={() => setTradePage((page) => page + 1)}>Next</Button>
            </div>
          )}
        </section>

        <section className="mt-5 card p-4">
          <h2 className="font-display font-bold text-sm mb-3 flex items-center gap-2"><Settings size={15} /> Settings</h2>
          <div className="mb-4">
            <p className="mb-2 text-sm font-semibold">Trading mode</p>
            <UiModeControl value={uiMode} onChange={setUiMode} ariaLabel="Trading mode setting" />
          </div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold">{dark ? 'Dark theme' : 'Light theme'}</span>
            <Button size="sm" variant="outline" onClick={toggleDark}>{dark ? 'Switch to light' : 'Switch to dark'}</Button>
          </div>
          <form onSubmit={savePassword} className="flex gap-2 mb-3">
            <input type="password" minLength={6} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password" className="min-w-0 flex-1 h-10 px-3 rounded-lg bg-ink-100 dark:bg-ink-800 text-sm" aria-label="New password" />
            <Button size="sm" type="submit" leftIcon={<KeyRound size={14} />}>Change</Button>
          </form>
          {passwordError && <p role="alert" className="text-xs text-error-600 mb-2">{passwordError}</p>}
          {passwordMessage && <p role="status" className="text-xs text-success-600 mb-2">{passwordMessage}</p>}
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="outline" leftIcon={<Download size={14} />} onClick={() => void exportMyTradesCsv().catch(() => undefined)}>Export CSV</Button>
            <Button size="sm" variant="outline" leftIcon={<LogOut size={14} />} onClick={() => void logout()}>Sign out</Button>
          </div>
        </section>

        <p className="mt-4 text-center text-xs text-ink-400">Virtual currency, not real money</p>
        <FooterNav />
      </div>
    </Shell>
  );
}
