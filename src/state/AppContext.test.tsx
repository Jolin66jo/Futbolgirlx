import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from './AppContext';
import { AuthProvider } from './AuthContext';
import { askPrice, bidPrice } from '../lib/market';
import { MOCK_CLUBS } from '../data/mockData';
import type { Player } from '../types';

vi.mock('../config', async (importOriginal) => ({
  ...await importOriginal<typeof import('../config')>(),
  USE_SUPABASE: false,
}));

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: () => ({
    from: (table: string) => {
      const result = { data: table === 'clubs' || table === 'latest_prices' ? [] : null, error: null };
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: null, error: null }),
        single: async () => ({ data: { value: 0.002 }, error: null }),
        then: (resolve: (value: typeof result) => unknown, reject?: (reason: unknown) => unknown) => Promise.resolve(result).then(resolve, reject),
      };
      return query;
    },
    channel: () => {
      const channel = { on: () => channel, subscribe: () => channel };
      return channel;
    },
    removeChannel: async () => 'ok',
  }),
}));

function capture(setApp: (app: ReturnType<typeof useApp>) => void) {
  return function Capture() {
    setApp(useApp());
    return null;
  };
}

const cachedPlayerFixture: Player = {
  kind: 'player',
  id: 'LA-p0',
  clubId: 'LA',
  name: 'Test Player',
  shortName: 'Test Player',
  abbr: 'TP',
  brandColor: '#ec4899',
  brandColor2: '#7c3aed',
  basePrice: 1,
  initialPrice: 1,
  anchorPrice: 1,
  currentPrice: 1,
  totalShares: 100000,
  sharesAvailable: 100000,
  performanceScore: 0.5,
  priceHistory: [],
  buzz: 50,
  position: 'FW',
  number: 1,
  age: 0,
  nationality: 'n/a',
  season: '2026',
  goals: 0,
  assists: 0,
  minutes: 0,
  appearances: 0,
};

describe('AppProvider trading state', () => {
  it('buys at ask, sells at bid, rejects cash and oversell, and persists holdings', () => {
    localStorage.clear();
    let app!: ReturnType<typeof useApp>;
    const Capture = capture((value) => { app = value; });
    const first = render(<AuthProvider><AppProvider><Capture /></AppProvider></AuthProvider>);

    const club = app.clubs.find((entry) => entry.id === 'LA')!;
    let result: ReturnType<typeof app.executeTradeByShares>;
    act(() => {
      result = app.executeTradeByShares('buy', 'club', 'LA', 100);
    });
    expect(result!.price).toBe(askPrice(club));
    expect(result!.ok).toBe(true);

    act(() => {
      const current = app.clubs.find((entry) => entry.id === 'LA')!;
      const sell = app.executeTradeByShares('sell', 'club', 'LA', 50);
      expect(sell.price).toBe(bidPrice(current));
    });

    act(() => {
      expect(app.executeTradeByShares('buy', 'club', 'LA', 1000).ok).toBe(false);
      expect(app.executeTradeByShares('sell', 'club', 'BAY', 1).message).toContain('do not own');
      expect(app.executeTradeByShares('buy', 'player', 'LA-p0', 1).ok).toBe(false);
    });

    act(() => {});
    first.unmount();

    let reloaded!: ReturnType<typeof useApp>;
    const ReloadCapture = capture((value) => { reloaded = value; });
    render(<AuthProvider><AppProvider><ReloadCapture /></AppProvider></AuthProvider>);
    expect(reloaded.portfolio.holdings.find((holding) => holding.kind === 'club' && holding.refId === 'LA')?.shares).toBe(50);

    const reloadedClub = reloaded.clubs.find((entry) => entry.id === 'LA')!;
    const holding = reloaded.portfolio.holdings.find((entry) => entry.kind === 'club' && entry.refId === 'LA')!;
    const netWorth = reloaded.portfolio.cash + bidPrice(reloadedClub) * holding.shares;
    expect(netWorth).toBeGreaterThan(0);
  });

  it('ignores unversioned localStorage keys and uses fx2 storage', () => {
    localStorage.clear();
    localStorage.setItem('fx_screen', JSON.stringify('portfolio'));
    localStorage.setItem('fx_onboarded', JSON.stringify(true));
    localStorage.setItem('fx_dark', JSON.stringify(true));
    localStorage.setItem('fx_portfolio', JSON.stringify({
      cash: 1,
      holdings: [{ kind: 'player', refId: 'LA-p0', shares: 999, avgBuyPrice: 1 }],
    }));

    let app!: ReturnType<typeof useApp>;
    const Capture = capture((value) => { app = value; });
    render(<AuthProvider><AppProvider><Capture /></AppProvider></AuthProvider>);

    expect(app.screen).toBe('splash');
    expect(app.onboarded).toBe(false);
    expect(app.dark).toBe(false);
    expect(app.portfolio.cash).toBe(10000);
    expect(app.portfolio.holdings).toEqual([]);
  });

  it('renames legacy ticker references in locally cached clubs, players, and holdings', () => {
    localStorage.clear();
    const oldIds = [['AC', 'LA'], ['GTH', 'NYNJ']] as const;
    const cachedClubs = oldIds.map(([oldId, newId]) => {
      const club = MOCK_CLUBS.find((entry) => entry.id === newId)!;
      return {
        ...club,
        id: oldId,
        shortName: oldId,
        abbr: oldId,
        keyPlayers: club.keyPlayers.map((player) => ({
          ...player,
          id: player.id.replace(newId, oldId),
        })),
      };
    });
    localStorage.setItem('fx2_clubs', JSON.stringify(cachedClubs));
    localStorage.setItem('fx2_players', JSON.stringify([{
      ...cachedPlayerFixture,
      id: cachedPlayerFixture.id.replace('LA', 'AC'),
      clubId: 'AC',
    }]));
    localStorage.setItem('fx2_portfolio', JSON.stringify({
      cash: 10000,
      holdings: oldIds.map(([oldId]) => ({ kind: 'club', refId: oldId, shares: 1, avgBuyPrice: 10 })),
    }));

    let app!: ReturnType<typeof useApp>;
    const Capture = capture((value) => { app = value; });
    render(<AuthProvider><AppProvider><Capture /></AppProvider></AuthProvider>);

    expect(app.clubs.slice(0, 2).map((club) => club.id)).toEqual(['LA', 'NYNJ']);
    expect(app.clubs.filter((club) => club.leagueId === 'damallsvenskan')).toHaveLength(14);
    expect(app.clubs.flatMap((club) => club.keyPlayers.map((player) => player.id))).toEqual([]);
    expect(app.players[0]).toMatchObject({ id: 'LA-p0', clubId: 'LA' });
    expect(app.portfolio.holdings.map((holding) => holding.refId)).toEqual(['LA', 'NYNJ']);
  });

  it('does not restore cached clubs from a league without seeded club data', () => {
    localStorage.clear();
    const staleLeagueClub = { ...MOCK_CLUBS[0], leagueId: 'uwcl' as const };
    localStorage.setItem('fx2_clubs', JSON.stringify([staleLeagueClub]));

    let app!: ReturnType<typeof useApp>;
    const Capture = capture((value) => { app = value; });
    render(<AuthProvider><AppProvider><Capture /></AppProvider></AuthProvider>);

    expect(app.clubs.some((club) => club.leagueId === 'uwcl')).toBe(false);
  });

  it('persists the selected UI mode under fx2_ui_mode', () => {
    localStorage.clear();
    localStorage.setItem('fx2_ui_mode', 'advanced');
    let app!: ReturnType<typeof useApp>;
    const Capture = capture((value) => { app = value; });
    const view = render(<AuthProvider><AppProvider><Capture /></AppProvider></AuthProvider>);
    expect(app.uiMode).toBe('advanced');

    act(() => app.setUiMode('simple'));
    expect(localStorage.getItem('fx2_ui_mode')).toBe('simple');
    view.unmount();

    let reloaded!: ReturnType<typeof useApp>;
    const ReloadCapture = capture((value) => { reloaded = value; });
    render(<AuthProvider><AppProvider><ReloadCapture /></AppProvider></AuthProvider>);
    expect(reloaded.uiMode).toBe('simple');
  });

  it('updates persisted Swedish ticker references', () => {
    localStorage.clear();
    const legacyClub = {
      ...MOCK_CLUBS[0],
      id: 'HIF',
      shortName: 'HIF',
      abbr: 'HIF',
      leagueId: 'damallsvenskan' as const,
    };
    localStorage.setItem('fx2_clubs', JSON.stringify([legacyClub]));
    localStorage.setItem('fx2_portfolio', JSON.stringify({
      cash: 10000,
      holdings: [{ kind: 'club', refId: 'HIF', shares: 2, avgBuyPrice: 0.1 }],
    }));

    let app!: ReturnType<typeof useApp>;
    const Capture = capture((value) => { app = value; });
    render(<AuthProvider><AppProvider><Capture /></AppProvider></AuthProvider>);

    expect(app.clubs.some((club) => club.id === 'HIF')).toBe(false);
    expect(app.getClub('HAM')?.id).toBe('HAM');
    expect(app.portfolio.holdings.map((holding) => holding.refId)).toEqual(['HAM']);
  });

  it('trades Swedish clubs and keeps holdings available across leagues', () => {
    localStorage.clear();
    let app!: ReturnType<typeof useApp>;
    const Capture = capture((value) => { app = value; });
    render(<AuthProvider><AppProvider><Capture /></AppProvider></AuthProvider>);

    let swedishTrade!: ReturnType<typeof app.executeTradeByShares>;
    let nwslTrade!: ReturnType<typeof app.executeTradeByShares>;
    act(() => {
      swedishTrade = app.executeTradeByShares('buy', 'club', 'HAM', 1);
      nwslTrade = app.executeTradeByShares('buy', 'club', 'LA', 1);
    });
    expect(swedishTrade.ok).toBe(true);
    expect(nwslTrade.ok).toBe(true);
    expect(app.portfolio.holdings.map((holding) => holding.refId)).toEqual(['HAM', 'LA']);
    expect(app.portfolio.holdings.find((holding) => holding.refId === 'HAM')?.avgBuyPrice)
      .toBe(swedishTrade.price);
  });
});
