import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const app = vi.hoisted(() => ({
  portfolio: { cash: 100, holdings: [] as Array<{ kind: 'club'; refId: string; shares: number; avgBuyPrice: number }> },
  executeTradeByShares: vi.fn(async (_side: string, _kind: string, _id: string, shares: number) => ({
    ok: true, shares, price: 10, total: shares * 10, newCash: 0,
  })),
  executeSupabaseTrade: vi.fn(),
  useSupabase: false,
  user: null as { email_confirmed_at: string | null } | null,
  marketSpread: 0.002,
  marketSupplyDepthValue: 100_000,
  marketImpactCap: 0.05,
  uiMode: 'simple' as 'simple' | 'advanced',
  setUiMode: vi.fn((mode: 'simple' | 'advanced') => { app.uiMode = mode; }),
  pushToast: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock('../state/AppContext', () => ({ useApp: () => app }));
vi.mock('../state/AuthContext', () => ({ useAuth: () => ({ user: app.user }) }));
vi.mock('../config', async () => ({
  ...await vi.importActual<typeof import('../config')>('../config'),
  get USE_SUPABASE() { return app.useSupabase; },
}));

import { TradeSheet } from './TradeSheet';

const entity = {
  kind: 'club' as const,
  id: 'KC',
  name: 'KC',
  shortName: 'KC',
  abbr: 'KC',
  brandColor: '#123456',
  brandColor2: '#654321',
  basePrice: 10,
  initialPrice: 10,
  anchorPrice: 10,
  currentPrice: 10,
  totalShares: 1000,
  sharesAvailable: 1000,
  performanceScore: 0.5,
  priceHistory: [],
  buzz: 50,
};

function renderSheet(side: 'buy' | 'sell' = 'buy') {
  return render(<TradeSheet open side={side} entity={entity} onClose={vi.fn()} />);
}

describe('TradeSheet quantity stepper', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    app.portfolio.cash = 100;
    app.portfolio.holdings = [];
    app.useSupabase = false;
    app.user = null;
    app.uiMode = 'simple';
    app.marketSupplyDepthValue = 100_000;
    app.marketImpactCap = 0.05;
    app.setUiMode.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('steps one share and supports keyboard page increments', () => {
    app.portfolio.cash = 1000;
    renderSheet();
    const input = screen.getByRole('spinbutton', { name: 'Shares' });
    fireEvent.click(screen.getByRole('button', { name: 'Increase shares' }));
    expect((input as HTMLInputElement).value).toBe('2');
    fireEvent.keyDown(input, { key: 'PageUp' });
    expect((input as HTMLInputElement).value).toBe('12');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect((input as HTMLInputElement).value).toBe('11');
    fireEvent.keyDown(input, { key: 'PageDown' });
    expect((input as HTMLInputElement).value).toBe('1');
  });

  it('rejects non-whole input and clamps values above the affordable maximum', () => {
    renderSheet();
    const input = screen.getByRole('spinbutton', { name: 'Shares' });
    fireEvent.change(input, { target: { value: '2.5' } });
    expect((input as HTMLInputElement).value).toBe('1');
    expect(screen.getByRole('status').textContent).toContain('whole number');
    fireEvent.change(input, { target: { value: '-3' } });
    expect((input as HTMLInputElement).value).toBe('1');
    fireEvent.change(input, { target: { value: 'letters' } });
    expect((input as HTMLInputElement).value).toBe('1');
    fireEvent.change(input, { target: { value: '100' } });
    expect((input as HTMLInputElement).value).toBe('9');
    expect(screen.getByRole('status').textContent).toContain('Maximum is 9 shares.');
  });

  it('caps buy quantity at the remaining club float', () => {
    render(<TradeSheet
      open
      side="buy"
      entity={{ ...entity, totalShares: 10_000_000, sharesAvailable: 4 }}
      onClose={vi.fn()}
    />);
    const input = screen.getByRole('spinbutton', { name: 'Shares' });
    expect(input.getAttribute('aria-valuemax')).toBe('4');
    fireEvent.change(input, { target: { value: '99' } });
    expect((input as HTMLInputElement).value).toBe('4');
    expect(screen.getByRole('status').textContent).toContain('Maximum is 4 shares.');
  });

  it('repeats while held and accelerates after the hold delay', () => {
    vi.useFakeTimers();
    renderSheet();
    const plus = screen.getByRole('button', { name: 'Increase shares' });
    fireEvent.pointerDown(plus);
    act(() => { vi.advanceTimersByTime(700); });
    fireEvent.pointerUp(plus);
    fireEvent.click(plus);
    expect(Number((screen.getByRole('spinbutton', { name: 'Shares' }) as HTMLInputElement).value)).toBeGreaterThan(2);
  });

  it('calculates the buy maximum from cash at estimated ask and uses it on submit', async () => {
    app.portfolio.cash = 100;
    renderSheet('buy');
    const input = screen.getByRole('spinbutton', { name: 'Shares' });
    fireEvent.change(input, { target: { value: '99' } });
    expect((input as HTMLInputElement).value).toBe('9');
    fireEvent.click(screen.getByRole('button', { name: 'Buy 9 shares' }));
    await act(async () => {});
    expect(app.executeTradeByShares).toHaveBeenCalledWith('buy', 'club', 'KC', 9);
  });

  it('clamps sells to owned shares and submits the holding maximum', async () => {
    app.portfolio.holdings = [{ kind: 'club', refId: 'KC', shares: 7, avgBuyPrice: 10 }];
    renderSheet('sell');
    const input = screen.getByRole('spinbutton', { name: 'Shares' });
    fireEvent.change(input, { target: { value: '99' } });
    expect((input as HTMLInputElement).value).toBe('7');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm sell' }));
    await act(async () => {});
    expect(app.executeTradeByShares).toHaveBeenCalledWith('sell', 'club', 'KC', 7);
  });

  it('disables controls at quantity bounds, exposes labels, and shows estimates', () => {
    app.uiMode = 'advanced';
    renderSheet();
    const decrease = screen.getByRole('button', { name: 'Decrease shares' });
    const increase = screen.getByRole('button', { name: 'Increase shares' });
    const input = screen.getByRole('spinbutton', { name: 'Shares' });
    expect((decrease as HTMLButtonElement).disabled).toBe(true);
    expect((increase as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByText('Estimate: total')).toBeTruthy();
    expect(screen.getByText('Estimate: price impact')).toBeTruthy();
    expect(screen.getByText('+0.01%')).toBeTruthy();
    fireEvent.change(input, { target: { value: '9' } });
    expect((increase as HTMLButtonElement).disabled).toBe(true);
    expect((decrease as HTMLButtonElement).disabled).toBe(false);
  });

  it('estimates instant impact from configured supply depth and cap', () => {
    app.portfolio.cash = 1000;
    app.marketSupplyDepthValue = 10_000;
    app.marketImpactCap = 0.03;
    app.uiMode = 'advanced';
    renderSheet();
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Shares' }), { target: { value: '10' } });
    expect(screen.getByText('+1.00%')).toBeTruthy();
  });

  it('shows accessible mode and side controls and hides advanced estimates in simple mode', () => {
    renderSheet();
    expect(screen.getByRole('radiogroup', { name: 'Trading mode' })).toBeTruthy();
    expect(screen.getByRole('radiogroup', { name: 'Order side' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Simple' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.queryByText('Estimated price impact')).toBeNull();
    expect(screen.getByText('Instant trade at the quoted price. No buyer needed.')).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: 'Advanced' }));
    expect(app.setUiMode).toHaveBeenCalledWith('advanced');
  });

  it('keeps entered shares when switching modes', () => {
    app.portfolio.cash = 1000;
    renderSheet();
    const quantity = screen.getByRole('spinbutton', { name: 'Shares' });
    fireEvent.change(quantity, { target: { value: '5' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Advanced' }));
    expect((quantity as HTMLInputElement).value).toBe('5');
  });

  it('converts amount to whole shares and shows the FXD left unspent', () => {
    app.portfolio.cash = 1000;
    app.uiMode = 'advanced';
    renderSheet();
    fireEvent.click(screen.getByRole('radio', { name: 'By amount (FXD)' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Amount (FXD)' }), { target: { value: '25.05' } });

    expect(screen.getByText('You will buy 2 shares for 20.02 FXD. 5.03 FXD stays unspent.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Buy 2 shares' })).toBeTruthy();
  });

  it('sets cash-based chips and max based on available funds', () => {
    app.portfolio.cash = 1000;
    app.uiMode = 'advanced';
    renderSheet();
    fireEvent.click(screen.getByRole('radio', { name: 'By amount (FXD)' }));
    fireEvent.click(screen.getByRole('button', { name: '25%' }));
    expect((screen.getByRole('spinbutton', { name: 'Amount (FXD)' }) as HTMLInputElement).value).toBe('250.00');
    fireEvent.click(screen.getByRole('button', { name: 'Max' }));
    expect((screen.getByRole('spinbutton', { name: 'Amount (FXD)' }) as HTMLInputElement).value).toBe('1000.00');
  });

  it('shows buy preview calculations for quote, spread, impact, cash, holding and average cost', () => {
    app.portfolio.cash = 1000;
    app.portfolio.holdings = [{ kind: 'club', refId: 'KC', shares: 5, avgBuyPrice: 8 }];
    app.uiMode = 'advanced';
    renderSheet();
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Shares' }), { target: { value: '10' } });

    expect(screen.getByText('Estimate: fill price per share')).toBeTruthy();
    expect(screen.getAllByText('10.01 FXD')).toHaveLength(3);
    expect(screen.getByText('100.10 FXD')).toBeTruthy();
    expect(screen.getByText('0.10 FXD')).toBeTruthy();
    expect(screen.getByText('Estimate: price impact').parentElement?.textContent).toContain('+0.10%');
    expect(screen.getByText('899.90 FXD')).toBeTruthy();
    expect(screen.getByText('15 shares')).toBeTruthy();
    expect(screen.getByText('9.34 FXD')).toBeTruthy();
  });

  it('shows sell preview calculations and warns on high impact', () => {
    app.portfolio.cash = 1000;
    app.portfolio.holdings = [{ kind: 'club', refId: 'KC', shares: 10, avgBuyPrice: 9.5 }];
    app.marketSupplyDepthValue = 2_000;
    app.marketImpactCap = 0.05;
    app.uiMode = 'advanced';
    renderSheet('sell');
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Shares' }), { target: { value: '10' } });

    expect(screen.getAllByText('9.99 FXD')).toHaveLength(2);
    expect(screen.getByText('-5.00%')).toBeTruthy();
    expect(screen.getByText('This order would move the price by 3% or more.')).toBeTruthy();
    expect(screen.getByText('0 shares')).toBeTruthy();
    expect(screen.getByText('+4.90 FXD')).toBeTruthy();
  });

  it('offers sell sizing chips and a sell-all action', () => {
    app.portfolio.cash = 1000;
    app.portfolio.holdings = [{ kind: 'club', refId: 'KC', shares: 10, avgBuyPrice: 9.5 }];
    app.uiMode = 'advanced';
    renderSheet();
    fireEvent.click(screen.getByRole('radio', { name: 'Sell' }));
    fireEvent.click(screen.getByRole('radio', { name: 'By amount (FXD)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Max' }));
    expect((screen.getByRole('spinbutton', { name: 'Amount (FXD)' }) as HTMLInputElement).value).toBe('99.90');
    fireEvent.click(screen.getByRole('button', { name: 'Sell all' }));
    expect((screen.getByRole('spinbutton', { name: 'Shares' }) as HTMLInputElement).value).toBe('10');
  });

  it('blocks unverified accounts from trading in the shared market', () => {
    app.useSupabase = true;
    app.user = { email_confirmed_at: null };
    renderSheet();
    expect(screen.getByText('Verify your email to trade')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Verify email to trade' }) as HTMLButtonElement).disabled).toBe(true);
    expect(app.executeSupabaseTrade).not.toHaveBeenCalled();
    expect(app.executeTradeByShares).not.toHaveBeenCalled();
  });
});
