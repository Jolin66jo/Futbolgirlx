import { beforeEach, describe, expect, it, vi } from 'vitest';

const supabaseMock = vi.hoisted(() => {
  const rpc = vi.fn();
  const auth = {
    getSession: vi.fn(),
    updateUser: vi.fn(),
  };
  const from = vi.fn();

  return { rpc, auth, from, client: { rpc, auth, from } };
});

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: () => supabaseMock.client,
}));

import {
  addToWatchlist,
  changePassword,
  cancelPriceOrder,
  createPriceOrder,
  exportMyTradesCsv,
  fetchMyPriceOrders,
  fetchMyTrades,
  fetchPortfolioHistory,
  fetchPriceHistory,
  fetchMarketConfig,
  listWatchlist,
  removeFromWatchlist,
  recordFeatureInterest,
  updateDisplayName,
  validateDisplayName,
  mapSupabaseError,
} from './supabase';

function queryResult(result: { data?: unknown; error?: unknown; count?: number | null }) {
  const builder: Record<string, unknown> = {};
  for (const method of ['select', 'eq', 'gte', 'order', 'range', 'insert', 'delete', 'update', 'single']) {
    builder[method] = vi.fn(() => builder);
  }
  builder.then = (resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) =>
    Promise.resolve({
      data: result.data ?? null,
      error: result.error ?? null,
      count: result.count ?? null,
    }).then(resolve, reject);
  return builder;
}

describe('Supabase data layer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabaseMock.auth.getSession.mockResolvedValue({
      data: { session: { user: { id: 'user-1' } } },
      error: null,
    });
  });

  it('fetches and maps price history', async () => {
    supabaseMock.rpc.mockResolvedValue({
      data: [{ ts: '2026-11-29T08:00:00Z', price: '34.500000' }],
      error: null,
    });

    await expect(fetchPriceHistory('KC', '1D')).resolves.toEqual([
      { t: Date.parse('2026-11-29T08:00:00Z'), p: 34.5 },
    ]);
    expect(supabaseMock.rpc).toHaveBeenCalledWith('price_history', { p_club: 'KC', p_range: '1D' });
  });

  it('records anonymous coming-soon feature interest through the RPC', async () => {
    supabaseMock.rpc.mockResolvedValue({ data: null, error: null });

    await expect(recordFeatureInterest('whale_tracker')).resolves.toBeUndefined();
    expect(supabaseMock.rpc).toHaveBeenCalledWith('record_feature_interest', {
      p_feature_key: 'whale_tracker',
    });
  });

  it('fetches and caches all required market pricing values in one request', async () => {
    const builder = queryResult({
      data: [
        { key: 'spread', value: '0.002' },
        { key: 'supply_depth_value', value: '100000' },
        { key: 'impact_cap', value: '0.05' },
      ],
    });
    supabaseMock.from.mockReturnValue(builder);

    await expect(fetchMarketConfig()).resolves.toEqual({
      spread: 0.002,
      supplyDepthValue: 100000,
      impactCap: 0.05,
    });
    await expect(fetchMarketConfig()).resolves.toEqual({
      spread: 0.002,
      supplyDepthValue: 100000,
      impactCap: 0.05,
    });
    expect(supabaseMock.from).toHaveBeenCalledTimes(1);
    expect(builder.select).toHaveBeenCalledWith('key,value');
  });

  it('fetches page 2 trades with exact counts and filters', async () => {
    const builder = queryResult({
      data: [{ id: 8, club_id: 'KC', side: 'buy', qty: 2, price: 34, total: 68, created_at: '2026-11-29T08:00:00Z' }],
      count: 21,
    });
    supabaseMock.from.mockReturnValue(builder);
    await expect(fetchMyTrades({ side: 'buy', club: 'KC', page: 2 })).resolves.toMatchObject({
      count: 21,
      page: 2,
      pageSize: 20,
      rows: [{ id: 8, qty: 2 }],
    });
  });

  it('lists, creates, and cancels price orders through scoped queries and RPCs', async () => {
    const builder = queryResult({
      data: [{
        id: '12',
        user_id: 'user-1',
        club_id: 'KC',
        order_type: 'limit_buy',
        quantity: '3',
        trigger_price: '32.5',
        status: 'open',
        filled_price: null,
        executed_trade_id: null,
        failure_reason: null,
        created_at: '2026-12-09T12:00:00Z',
        updated_at: '2026-12-09T12:00:00Z',
        filled_at: null,
      }],
    });
    supabaseMock.from.mockReturnValue(builder);
    await expect(fetchMyPriceOrders()).resolves.toMatchObject([
      { id: 12, quantity: 3, trigger_price: 32.5, status: 'open' },
    ]);

    supabaseMock.rpc.mockResolvedValue({ data: '13', error: null });
    await expect(createPriceOrder({
      clubId: 'KC',
      orderType: 'limit_buy',
      quantity: 3,
      triggerPrice: 32.5,
    })).resolves.toBe(13);
    expect(supabaseMock.rpc).toHaveBeenCalledWith('create_price_order', {
      p_club: 'KC',
      p_order_type: 'limit_buy',
      p_quantity: 3,
      p_trigger_price: 32.5,
    });

    supabaseMock.rpc.mockResolvedValue({ data: null, error: null });
    await expect(cancelPriceOrder(13)).resolves.toBeUndefined();
    expect(supabaseMock.rpc).toHaveBeenLastCalledWith('cancel_price_order', { p_order_id: 13 });
  });

  it('handles portfolio history across the 1000-row API limit', async () => {
    let call = 0;
    supabaseMock.from.mockImplementation(() => {
      const data = call++ === 0
        ? Array.from({ length: 1000 }, (_, i) => ({ taken_at: `2026-11-${String((i % 28) + 1).padStart(2, '0')}T00:00:00Z`, cash: 9000, holdings_value: 1000, net_worth: 10000 }))
        : [{ taken_at: '2026-12-01T00:00:00Z', cash: 9000, holdings_value: 1100, net_worth: 10100 }];
      return queryResult({ data });
    });
    const rows = await fetchPortfolioHistory('ALL');
    expect(rows).toHaveLength(1001);
  });

  it('validates display names', () => {
    expect(validateDisplayName('  t_rader-1  ')).toBeNull();
    expect(validateDisplayName('ab')).toBe('Display name must be 3 to 20 characters.');
    expect(validateDisplayName('Bad!Name')).toBe('Use only letters, numbers, spaces, underscores and hyphens.');
  });

  it('updates and maps profile and password operations', async () => {
    const profileBuilder = queryResult({ data: { display_name: 'Trader 2026' } });
    supabaseMock.from.mockReturnValue(profileBuilder);
    await expect(updateDisplayName('  Trader 2026  ')).resolves.toBe('Trader 2026');

    supabaseMock.auth.updateUser.mockResolvedValue({ error: null });
    await expect(changePassword('strong-pass')).resolves.toBeUndefined();
  });

  it('adds, lists, and removes watchlist entries', async () => {
    supabaseMock.from.mockReturnValue(queryResult({ data: [{ club_id: 'KC' }] }));
    await expect(listWatchlist()).resolves.toEqual(['KC']);
    await expect(addToWatchlist('KC')).resolves.toBeUndefined();
    await expect(removeFromWatchlist('KC')).resolves.toBeUndefined();
  });

  it('exports only returned own-trade rows as CSV', async () => {
    supabaseMock.from.mockReturnValue(queryResult({
      data: [{ id: 1, club_id: 'KC', side: 'buy', qty: 2, price: 34.5, total: 69, created_at: '2026-11-29T08:00:00Z' }],
    }));
    const csv = await exportMyTradesCsv();
    expect(csv).toContain('id,club_id,side,qty,price,total,created_at');
    expect(csv).toContain('1,KC,buy,2,34.5,69,2026-11-29T08:00:00Z');
  });

  it('maps friendly data-layer errors', () => {
    expect(mapSupabaseError(new Error('not authenticated'), 'fallback')).toBe('Please sign in to continue.');
    expect(mapSupabaseError(new Error('email not verified'), 'fallback')).toBe('Confirm your email address before creating price orders or trading.');
    expect(mapSupabaseError(new Error('network failed'), 'fallback')).toBe('Connection issue. Check your network and try again.');
  });
});
