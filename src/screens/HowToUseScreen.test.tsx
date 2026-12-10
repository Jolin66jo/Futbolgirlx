import { cleanup, render, screen } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GLOSSARY } from '../data/glossary';
import { HowToUseScreen } from './HowToUseScreen';

vi.mock('../state/AppContext', () => ({
  useApp: () => ({ navigate: vi.fn() }),
}));

afterEach(cleanup);

describe('market glossary and explanation', () => {
  it('keeps the requested basic and advanced definitions', () => {
    expect(GLOSSARY.demand).toEqual({
      text: 'The FXD value of shares players hold in a club raises its long-run price level. Selling lowers it; equal FXD values affect every club by the same percentage.',
      level: 'basic',
    });
    expect(GLOSSARY.float).toEqual({
      text: 'The total number of shares a club has in the game. Every club has 10,000,000 shares.',
      level: 'basic',
    });
    expect(GLOSSARY.price_impact).toEqual({
      text: 'Your trade moves the price straight away based on the FXD value of its shares, up to 5% per order. The long-run level adjusts to the FXD value of shares held.',
      level: 'basic',
    });
    expect(GLOSSARY.league_position).toEqual({
      text: "A club's base price level reflects its final regular-season position. Playoffs do not count.",
      level: 'basic',
    });
    expect(GLOSSARY.valuation).toEqual({
      text: 'An estimate of what a club is worth, used to set its starting price. Published figures are labelled Forbes 2026; other estimates use Futfex valuation.',
      level: 'basic',
    });
    expect(GLOSSARY.order_preview.text).toBe('An estimate of what your trade will cost and how it will change your holding, shown before you confirm.');
    expect(GLOSSARY.position_size.text).toBe('How many shares, or how much FXD, you put into one trade.');
    expect(GLOSSARY.cost_basis.text).toBe('What you paid in total for the shares you hold.');
    expect(GLOSSARY.realized_pl.text).toBe('The gain or loss you lock in when you sell.');
    expect(GLOSSARY.advanced_mode.text).toBe('Shows extra detail and tools. Your account and holdings are the same in both modes.');
    expect(Object.values(GLOSSARY).every((entry) => entry.level === 'basic' || entry.level === 'advanced')).toBe(true);
  });

  it('filters basic and advanced glossary entries', () => {
    render(<HowToUseScreen />);
    for (const [term, entry] of Object.entries(GLOSSARY).filter(([, value]) => value.level === 'basic')) {
      expect(screen.getByText(term.replace(/_/g, ' '))).toBeTruthy();
      expect(screen.getByText(entry.text)).toBeTruthy();
    }
    expect(screen.queryByText('order preview')).toBeNull();

    fireEvent.click(screen.getByRole('radio', { name: 'Advanced' }));
    for (const [term, entry] of Object.entries(GLOSSARY).filter(([, value]) => value.level === 'advanced')) {
      expect(screen.getByText(term.replace(/_/g, ' '))).toBeTruthy();
      expect(screen.getByText(entry.text)).toBeTruthy();
    }
    expect(screen.queryByText('demand')).toBeNull();
  });

  it('explains the current price factors in a virtual game', () => {
    render(<HowToUseScreen />);
    expect(screen.getByText(/The valuation glossary explains the starting price estimate and its source/)).toBeTruthy();
    expect(screen.getByText(/Trading uses virtual shares and virtual currency/)).toBeTruthy();
    expect(screen.getByText(/The NWSL, WSL, and Damallsvenskan markets are available now/)).toBeTruthy();
    expect(screen.getByText(/Supply depth is measured in FXD/)).toBeTruthy();
    expect(screen.queryByText(/Coming Soon/)).toBeNull();
  });

  it('keeps glossary text free of club names, investment wording, and promises of gains', () => {
    const data = JSON.parse(readFileSync(join(process.cwd(), 'src/data/futbolx_data.json'), 'utf8')) as {
      clubs: Array<{ name: string }>;
    };
    const texts = Object.values(GLOSSARY).map((entry) => entry.text);
    for (const text of texts) {
      expect(text).not.toMatch(/\binvest in\b/i);
      expect(text).not.toMatch(/\b(?:guaranteed|promise of|will)\s+(?:any\s+)?(?:gains?|profits?|returns?)\b/i);
      for (const club of data.clubs) {
        expect(text.toLowerCase()).not.toContain(club.name.toLowerCase());
      }
    }
  });

  it('ensures every InfoTip id used in application TSX exists in the glossary', () => {
    const filesUnder = (directory: string): string[] => readdirSync(directory, { withFileTypes: true })
      .flatMap((entry) => {
        const path = join(directory, entry.name);
        return entry.isDirectory() ? filesUnder(path) : entry.name.endsWith('.tsx') ? [path] : [];
      });
    const source = filesUnder(join(process.cwd(), 'src'))
      .map((path) => readFileSync(path, 'utf8'))
      .join('\n');
    const ids = [...source.matchAll(/<InfoTip\b[^>]*\bid="([a-z_]+)"/g)].map((match) => match[1]);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(Object.prototype.hasOwnProperty.call(GLOSSARY, id), `Unknown InfoTip id: ${id}`).toBe(true);
    }
  });
});
