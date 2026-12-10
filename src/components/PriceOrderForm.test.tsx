import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_CLUBS } from '../data/mockData';
import { PriceOrderForm } from './PriceOrderForm';

const { createPriceOrder } = vi.hoisted(() => ({ createPriceOrder: vi.fn() }));

vi.mock('../data/supabase', () => ({ createPriceOrder }));

describe('price order form', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('searches and submits a stop-loss order for the selected club', async () => {
    createPriceOrder.mockResolvedValue(17);
    const club = MOCK_CLUBS[0];
    render(<PriceOrderForm clubs={[club]} />);

    fireEvent.change(screen.getByLabelText('Search clubs'), { target: { value: club.abbr } });
    fireEvent.change(screen.getByLabelText('Choose club'), { target: { value: club.id } });
    fireEvent.change(screen.getByLabelText('Order type'), { target: { value: 'stop_loss' } });
    fireEvent.change(screen.getByLabelText('Shares'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Target price (FXD/share)'), { target: { value: '12.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));

    await waitFor(() => expect(createPriceOrder).toHaveBeenCalledWith({
      clubId: club.id,
      orderType: 'stop_loss',
      quantity: 2,
      triggerPrice: 12.5,
    }));
    expect((await screen.findByRole('status')).textContent).toContain('Price order #17 is open.');
    expect(screen.getByText(/Limit orders respect your target after the spread/)).toBeTruthy();
  });
});
