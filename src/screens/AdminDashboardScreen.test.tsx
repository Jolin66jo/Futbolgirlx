import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminDashboardScreen } from './AdminDashboardScreen';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  fetchAdminDashboard: vi.fn(),
  useAuth: vi.fn(),
}));

vi.mock('../state/AppContext', () => ({ useApp: () => ({ navigate: mocks.navigate }) }));
vi.mock('../state/AuthContext', () => ({ useAuth: mocks.useAuth }));
vi.mock('../data/adminDashboard', () => ({
  fetchAdminDashboard: mocks.fetchAdminDashboard,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('admin dashboard screen', () => {
  it('does not request dashboard data for a non-admin account', () => {
    mocks.useAuth.mockReturnValue({
      user: { app_metadata: {} },
      loading: false,
    });

    render(<AdminDashboardScreen />);

    expect(screen.getByText('Admin access required')).toBeTruthy();
    expect(mocks.fetchAdminDashboard).not.toHaveBeenCalled();
  });

  it('shows aggregate metrics and loads the selected period for admins', async () => {
    mocks.useAuth.mockReturnValue({
      user: { app_metadata: { role: 'admin' } },
      loading: false,
    });
    mocks.fetchAdminDashboard.mockResolvedValue({
      period: '7d',
      generatedAt: '2026-12-10T12:00:00Z',
      marketMovement: [
        { bucketAt: '2026-12-09T00:00:00Z', averageChangePct: -1.5 },
        { bucketAt: '2026-12-09T06:00:00Z', averageChangePct: 2.25 },
      ],
      trades: { total: 14, buys: 9, sells: 5, buyVolumeFxd: 1200, sellVolumeFxd: 850, sharesTraded: 130 },
      topClubs: [{ ticker: 'KC', tradeCount: 6, volumeFxd: 700 }],
      priceOrders: [{ status: 'open', count: 2 }],
      featureInterest: [{ featureKey: 'whale_tracker', clickCount: 4, updatedAt: '2026-12-10T12:00:00Z' }],
      accounts: { total: 25, emailVerified: 20 },
    });

    render(<AdminDashboardScreen />);

    expect(await screen.findByText('14')).toBeTruthy();
    expect(screen.getByText('KC')).toBeTruthy();
    expect(screen.getByText('whale tracker')).toBeTruthy();
    expect(screen.getByRole('img', { name: /average market percentage movement/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: '24h' }));
    expect(mocks.fetchAdminDashboard).toHaveBeenLastCalledWith('24h');
  });
});
