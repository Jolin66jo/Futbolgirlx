import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PriceOrderManager } from './PriceOrderManager';

const { fetchMyPriceOrders, cancelPriceOrder, createPriceOrder } = vi.hoisted(() => ({
  fetchMyPriceOrders: vi.fn(),
  cancelPriceOrder: vi.fn(),
  createPriceOrder: vi.fn(),
}));

vi.mock('../data/supabase', () => ({
  fetchMyPriceOrders,
  cancelPriceOrder,
  createPriceOrder,
}));

const openOrder = {
  id: 21,
  user_id: 'user-1',
  club_id: 'KC',
  order_type: 'limit_buy' as const,
  quantity: 2,
  trigger_price: 30,
  status: 'open' as const,
  filled_price: null,
  executed_trade_id: null,
  failure_reason: null,
  created_at: '2026-12-09T12:00:00Z',
  updated_at: '2026-12-09T12:00:00Z',
  filled_at: null,
};

describe('price order manager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows account orders and refreshes after cancellation', async () => {
    fetchMyPriceOrders.mockResolvedValueOnce([openOrder]).mockResolvedValueOnce([
      { ...openOrder, status: 'cancelled' },
    ]);
    cancelPriceOrder.mockResolvedValue(undefined);
    render(<PriceOrderManager clubs={[]} />);

    expect(await screen.findByText('Limit buy · KC')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order 21' }));

    await waitFor(() => expect(cancelPriceOrder).toHaveBeenCalledWith(21));
    expect(await screen.findByText('cancelled')).toBeTruthy();
    expect(fetchMyPriceOrders).toHaveBeenCalledTimes(2);
  });
});
