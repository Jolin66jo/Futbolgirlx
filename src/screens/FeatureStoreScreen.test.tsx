import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BottomNav } from '../components/BottomNav';
import { FeatureStoreScreen } from './FeatureStoreScreen';

const { navigate, pushToast, recordFeatureInterest } = vi.hoisted(() => ({
  navigate: vi.fn(),
  pushToast: vi.fn(),
  recordFeatureInterest: vi.fn(),
}));

vi.mock('../state/AppContext', () => ({
  useApp: () => ({
    screen: 'landing',
    navigate,
    pushToast,
  }),
}));

vi.mock('../data/supabase', () => ({ recordFeatureInterest }));

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

describe('feature store', () => {
  it('lists the supplied features and explains that checkout is unavailable', () => {
    render(<FeatureStoreScreen />);

    expect(screen.getByText('Checkout not active')).toBeTruthy();
    expect(screen.getByText('5,000 FXD')).toBeTruthy();
    expect(screen.getByText('15,000 FXD')).toBeTruthy();
    expect(screen.getByText('100,000 FXD')).toBeTruthy();
    expect(screen.getByText('Portfolio Reset')).toBeTruthy();
    expect(screen.getByText('Margin / Leverage Pass')).toBeTruthy();
    expect(screen.getByText('Short-Selling Unlock')).toBeTruthy();
    expect(screen.getByText('Overdraft Protection')).toBeTruthy();
    expect(screen.getByText('£19.99')).toBeTruthy();
    expect(screen.getByText('Running low on FXD? Top up your virtual-currency wallet and keep playing.')).toBeTruthy();
    expect(screen.getByText('Reset your portfolio and negative P&L history, then start again with 10,000 FXD. One-time purchase.')).toBeTruthy();
    expect(screen.getByText('Market buys and sells remain available without a paid unlock. Set limit-buy, limit-sell, or stop-loss orders on a club page and manage them in your profile. Orders run on market ticks; a stop-loss sale may fill below your stop.')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Unavailable' }).every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
  });

  it('uses a house for Home, a trophy for League, a dollar for Store, and a TV for Stream', () => {
    render(<BottomNav />);

    const homeButton = screen.getByRole('button', { name: 'Home' });
    expect(homeButton.querySelector('.lucide-home')).toBeTruthy();
    const leagueButton = screen.getByRole('button', { name: 'League' });
    expect(leagueButton.querySelector('.lucide-trophy')).toBeTruthy();
    const storeButton = screen.getByRole('button', { name: 'Store' });
    expect(storeButton.querySelector('.lucide-dollar-sign')).toBeTruthy();
    expect(storeButton.querySelector('.lucide-tv')).toBeNull();
    expect(storeButton.textContent).toBe('');
    const streamButton = screen.getByRole('button', { name: 'Stream' });
    expect(streamButton.querySelector('.lucide-tv')).toBeTruthy();
    expect(streamButton.textContent).toBe('');
    expect(screen.queryByRole('button', { name: 'Toggle dark mode' })).toBeNull();
    fireEvent.click(storeButton);

    expect(navigate).toHaveBeenCalledWith('feature-store');
    fireEvent.click(streamButton);
    expect(navigate).toHaveBeenLastCalledWith('stream');
  });

  it('records anonymous interest and explains that it does not subscribe to notifications', async () => {
    recordFeatureInterest.mockResolvedValue(undefined);
    render(<FeatureStoreScreen />);

    fireEvent.click(screen.getByRole('button', { name: 'Notify Me about Whale Tracker' }));

    expect(await screen.findByRole('button', { name: 'Interest recorded for Whale Tracker' })).toBeTruthy();
    expect(recordFeatureInterest).toHaveBeenCalledWith('whale_tracker');
    expect(pushToast).toHaveBeenCalledWith(expect.objectContaining({
      tone: 'success',
      title: 'Interest recorded',
      body: expect.stringContaining('This does not subscribe you to notifications.'),
    }));
  });

  it('shows an error when interest tracking fails', async () => {
    recordFeatureInterest.mockRejectedValue(new Error('Connection issue. Try again.'));
    render(<FeatureStoreScreen />);

    fireEvent.click(screen.getByRole('button', { name: 'Notify Me about Whale Tracker' }));

    expect(await screen.findByRole('button', { name: 'Notify Me about Whale Tracker' })).toBeTruthy();
    expect(pushToast).toHaveBeenCalledWith(expect.objectContaining({
      tone: 'error',
      title: 'Unable to record interest',
      body: 'Connection issue. Try again.',
    }));
  });
});
