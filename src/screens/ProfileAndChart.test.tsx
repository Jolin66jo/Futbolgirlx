import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({
  fetchPriceHistory: vi.fn(),
  fetchProfile: vi.fn(),
  fetchStartingCash: vi.fn(),
  listWatchlist: vi.fn(),
  fetchPortfolioHistory: vi.fn(),
  fetchMyTrades: vi.fn(),
  fetchMyPriceOrders: vi.fn(),
  updateDisplayName: vi.fn(),
  changePassword: vi.fn(),
  exportMyTradesCsv: vi.fn(),
}));

const authMock = vi.hoisted(() => ({
  loggedOut: false,
  user: {
    id: 'user-1',
    email: 'trader@example.com',
    email_confirmed_at: '2026-11-29T00:00:00Z',
    created_at: '2026-11-01T00:00:00Z',
  },
  displayName: 'Trader',
}));

vi.mock('../data/supabase', async () => {
  const actual = await vi.importActual<typeof import('../data/supabase')>('../data/supabase');
  return {
    ...actual,
    fetchPriceHistory: mocks.fetchPriceHistory,
    fetchProfile: mocks.fetchProfile,
    fetchStartingCash: mocks.fetchStartingCash,
    listWatchlist: mocks.listWatchlist,
    fetchPortfolioHistory: mocks.fetchPortfolioHistory,
    fetchMyTrades: mocks.fetchMyTrades,
    fetchMyPriceOrders: mocks.fetchMyPriceOrders,
    updateDisplayName: mocks.updateDisplayName,
    changePassword: mocks.changePassword,
    exportMyTradesCsv: mocks.exportMyTradesCsv,
  };
});

vi.mock('../state/AuthContext', () => ({
  useAuth: () => ({
    user: authMock.loggedOut ? null : authMock.user,
    displayName: authMock.loggedOut ? null : authMock.displayName,
    signOut: vi.fn(),
  }),
}));

const appMock = vi.hoisted(() => ({
  selectedClubId: 'LA',
  screen: 'club-detail',
  navigate: vi.fn(),
  portfolio: { cash: 10000, holdings: [] as Array<{ kind: 'club'; refId: string; shares: number; avgBuyPrice: number }> },
  portfolioLoading: false,
  portfolioError: null,
  refreshPortfolio: vi.fn(),
  marketSpread: 0.002,
  uiMode: 'simple' as 'simple' | 'advanced',
  trades: [],
  dark: false,
  toggleDark: vi.fn(),
  watchlistIds: [] as string[],
  toggleWatchlist: vi.fn(),
  getClub: (id: string) => ({
    kind: 'club',
    id,
    name: id,
    shortName: id,
    abbr: id,
    displayName: 'Test market city',
    leagueId: 'nwsl',
    city: 'Test City',
    stadium: 'Test Stadium',
    stadiumCapacity: 10000,
    stadiumAddress: 'Test Address',
    sponsor: 'Test Sponsor',
    foundedYear: 2020,
    avgAttendance: 5000,
    statusNote: null,
    brandColor: '#ec4899',
    brandColor2: '#8b5cf6',
    basePrice: 34,
    initialPrice: 34,
    anchorPrice: 34,
    currentPrice: 34,
    totalShares: 10000000,
    sharesAvailable: 9975000,
    sharesHeld: 25000,
    performanceScore: 0.5,
    priceHistory: [{ t: Date.parse('2026-11-29T00:00:00Z'), p: 34 }],
    buzz: 50,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    fixtures: [],
    keyPlayers: [],
  }),
  clubs: [],
  getPlayer: vi.fn(),
}));

vi.mock('../state/AppContext', () => ({
  useApp: () => appMock,
}));

vi.mock('../data', () => ({
  dataService: {
    getAnalytics: vi.fn(async () => null),
  },
}));

import { ClubDetailScreen } from './ClubDetailScreen';
import { ProfileScreen } from './ProfileScreen';
import { PriceChart } from '../components/PriceChart';

describe('Profile and chart states', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    authMock.loggedOut = false;
    appMock.selectedClubId = 'LA';
    appMock.uiMode = 'simple';
    appMock.portfolio.holdings = [];
    mocks.fetchPriceHistory.mockResolvedValue([]);
    mocks.fetchMyPriceOrders.mockResolvedValue([]);
  });

  it('switches chart ranges and shows the honest empty state', async () => {
    mocks.fetchPriceHistory.mockResolvedValue([]);
    render(<ClubDetailScreen />);
    await waitFor(() => expect(screen.getByText('History builds over time')).toBeTruthy());
    fireEvent.click(screen.getByRole('tab', { name: '1W' }));
    await waitFor(() => expect(mocks.fetchPriceHistory).toHaveBeenCalledWith('LA', '1W'));
  });

  it('shows player-held shares and their percentage of float', () => {
    render(<ClubDetailScreen />);
    expect(screen.getByText('Held by players: 25,000 shares')).toBeTruthy();
    expect(screen.getByText('0.3% of float')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Information about float: The total number/ })).toBeTruthy();
  });

  it('opens the price-order form from a club page', () => {
    render(<ClubDetailScreen />);

    fireEvent.click(screen.getByRole('button', { name: 'Set price order' }));

    expect(screen.getByRole('dialog').textContent).toContain('Price-trigger order');
    expect(screen.getByLabelText('Order type')).toBeTruthy();
  });

  it('shows advanced market history and available season positions', async () => {
    appMock.uiMode = 'advanced';
    mocks.fetchPriceHistory.mockResolvedValue([
      { t: Date.parse('2026-11-28T00:00:00Z'), p: 32 },
      { t: Date.parse('2026-11-29T00:00:00Z'), p: 33 },
    ]);
    const { dataService } = await import('../data');
    vi.mocked(dataService.getAnalytics).mockResolvedValue({
      leaguePositions: [{ season: 2025, position: 4 }],
      squadValueTrend: [],
      playerTurnover: [],
      attendanceTrend: [],
      coachTenure: [],
    });

    render(<ClubDetailScreen />);
    expect(await screen.findByText('24-hour market detail')).toBeTruthy();
    expect(screen.getByText('Season finishing positions')).toBeTruthy();
    expect(screen.getByText('Position 4')).toBeTruthy();
    expect(screen.getByText('24h high').parentElement?.parentElement?.textContent).toContain('$34.00');
  });

  it('shows cost basis and unrealised P&L in advanced portfolio mode', async () => {
    appMock.uiMode = 'advanced';
    appMock.portfolio.holdings = [{ kind: 'club', refId: 'LA', shares: 5, avgBuyPrice: 10 }];
    const { PortfolioScreen } = await import('./PortfolioScreen');
    render(<PortfolioScreen />);

    expect(await screen.findByLabelText('Sort holdings')).toBeTruthy();
    expect(screen.getByText(/Cost basis 50\.00 FXD/)).toBeTruthy();
    expect(screen.getByText(/average cost 10\.00 FXD/)).toBeTruthy();
    expect(screen.getByText(/unrealised P&L \+119\.83 FXD/)).toBeTruthy();
  });

  it('renders the reusable chart empty state', () => {
    render(<PriceChart data={[]} />);
    expect(screen.getByText('No price history yet.')).toBeTruthy();
  });

  it('renders profile loading state', async () => {
    mocks.fetchProfile.mockImplementation(() => new Promise((resolve) => {
      setTimeout(() => resolve({ display_name: 'Trader', created_at: '2026-11-01T00:00:00Z' }), 100);
    }));
    mocks.fetchStartingCash.mockResolvedValue(10000);
    mocks.listWatchlist.mockResolvedValue([]);
    mocks.fetchPortfolioHistory.mockResolvedValue([]);
    mocks.fetchMyTrades.mockResolvedValue({ rows: [], count: 0, page: 1, pageSize: 20 });
    render(<ProfileScreen />);
    expect(screen.getByRole('status').textContent).toContain('Loading');
  });

  it('shows a guest profile without exposing private account data when signed out', () => {
    authMock.loggedOut = true;
    render(<ProfileScreen />);
    expect(screen.getByText('Guest profile')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign in or create account' })).toBeTruthy();
    expect(screen.queryByText('Sign in to view your profile')).toBeNull();
    expect(screen.queryByText('Portfolio snapshot')).toBeNull();
    expect(screen.queryByText('Activity')).toBeNull();
  });

  it('renders profile empty and no-holdings states', async () => {
    mocks.fetchProfile.mockResolvedValue({ display_name: 'Trader', created_at: '2026-11-01T00:00:00Z' });
    mocks.fetchStartingCash.mockResolvedValue(10000);
    mocks.listWatchlist.mockResolvedValue([]);
    mocks.fetchPortfolioHistory.mockResolvedValue([]);
    mocks.fetchMyTrades.mockResolvedValue({ rows: [], count: 0, page: 1, pageSize: 20 });
    render(<ProfileScreen />);
    await waitFor(() => expect(screen.getByText('No holdings yet.')).toBeTruthy());
    expect(screen.getAllByText('History builds over time').length).toBeGreaterThan(0);
    expect(screen.getByText('No trades yet.')).toBeTruthy();
  });

  it('renders profile error state', async () => {
    mocks.fetchProfile.mockRejectedValue(new Error('Unable to load your profile.'));
    mocks.fetchStartingCash.mockResolvedValue(10000);
    mocks.listWatchlist.mockResolvedValue([]);
    mocks.fetchPortfolioHistory.mockResolvedValue([]);
    mocks.fetchMyTrades.mockResolvedValue({ rows: [], count: 0, page: 1, pageSize: 20 });
    render(<ProfileScreen />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Unable to load'));
  });
});
