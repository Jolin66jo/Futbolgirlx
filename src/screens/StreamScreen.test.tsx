import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StreamScreen } from './StreamScreen';

const appMock = vi.hoisted(() => ({
  navigate: vi.fn(),
  clubs: [{
    id: 'KC',
    abbr: 'KC',
    city: 'Kansas City',
    leagueId: 'nwsl',
    basePrice: 12,
    initialPrice: 12,
    anchorPrice: 12,
    currentPrice: 12.5,
    priceHistory: [{ t: 1, p: 12 }, { t: 2, p: 12.5 }],
  }],
}));

vi.mock('../state/AppContext', () => ({
  useApp: () => appMock,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('stream screen', () => {
  it('shows the video placeholder, market ticker and honest news empty state', () => {
    render(<StreamScreen />);

    expect(screen.getByRole('region', { name: 'Video stream' }).textContent).toContain('Video coverage is not available yet');
    expect(screen.getByRole('region', { name: 'Market tickers' }).textContent).toContain('KC');
    expect(screen.getByRole('region', { name: 'Market tickers' }).textContent).toContain('12.50 FXD');
    expect(screen.getByRole('region', { name: 'News' }).textContent).toContain('No stories to show yet');
  });

  it('opens a club from its ticker card', () => {
    render(<StreamScreen />);

    fireEvent.click(screen.getByRole('button', { name: 'Open KC, Kansas City' }));

    expect(appMock.navigate).toHaveBeenCalledWith('club-detail', { clubId: 'KC', leagueId: 'nwsl' });
  });
});
