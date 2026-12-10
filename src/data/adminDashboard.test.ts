import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.hoisted(() => vi.fn());

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: () => ({ rpc }),
}));

import { fetchAdminDashboard } from './adminDashboard';

describe('admin dashboard data', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fetches and maps the aggregate dashboard response', async () => {
    rpc.mockResolvedValue({
      data: {
        period: '7d',
        generated_at: '2026-12-10T12:00:00Z',
        market_movement: [{ bucket_at: '2026-12-10T06:00:00Z', average_change_pct: 1.25 }],
        trades: { total: 3, buys: 2, sells: 1, buy_volume_fxd: 50, sell_volume_fxd: 20, shares_traded: 7 },
        top_clubs: [{ ticker: 'KC', trade_count: 3, volume_fxd: 70 }],
        price_orders: [{ status: 'open', count: 1 }],
        feature_interest: [{ feature_key: 'whale_tracker', click_count: 4, updated_at: '2026-12-10T11:00:00Z' }],
        accounts: { total: 10, email_verified: 8 },
      },
      error: null,
    });

    await expect(fetchAdminDashboard('7d')).resolves.toMatchObject({
      period: '7d',
      marketMovement: [{ bucketAt: '2026-12-10T06:00:00Z', averageChangePct: 1.25 }],
      trades: { total: 3, buyVolumeFxd: 50 },
      topClubs: [{ ticker: 'KC', volumeFxd: 70 }],
      accounts: { total: 10, emailVerified: 8 },
    });
    expect(rpc).toHaveBeenCalledWith('admin_dashboard', { p_period: '7d' });
  });

  it('rejects malformed aggregate values instead of displaying them as zero', async () => {
    rpc.mockResolvedValue({
      data: {
        period: '7d',
        generated_at: '2026-12-10T12:00:00Z',
        market_movement: [],
        trades: { total: null, buys: 0, sells: 0, buy_volume_fxd: 0, sell_volume_fxd: 0, shares_traded: 0 },
        top_clubs: [],
        price_orders: [],
        feature_interest: [],
        accounts: { total: 0, email_verified: 0 },
      },
      error: null,
    });

    await expect(fetchAdminDashboard('7d')).rejects.toThrow('invalid trade count');
  });
});
