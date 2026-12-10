import { describe, expect, it } from 'vitest';
import { DAMALLSVENSKAN_CLUBS } from './damallsvenskanData';
import { NWSL_CLUBS } from './nwslData';
import { WSL_CLUBS } from './wslData';

describe('WSL market data', () => {
  it('contains 14 uniquely ticked WSL clubs', () => {
    expect(WSL_CLUBS).toHaveLength(14);
    expect(new Set(WSL_CLUBS.map((club) => club.id)).size).toBe(14);
    expect(WSL_CLUBS.every((club) => /^[A-Z]{3,5}$/.test(club.id))).toBe(true);
  });

  it('uses unique valid tickers across all 44 loaded clubs', () => {
    const allClubs = [...NWSL_CLUBS, ...WSL_CLUBS, ...DAMALLSVENSKAN_CLUBS];
    const tickers = allClubs.map((club) => club.id);
    expect(allClubs).toHaveLength(44);
    expect(new Set(tickers).size).toBe(44);
    expect(tickers.every((ticker) => /^[A-Z0-9]{2,5}$/.test(ticker))).toBe(true);
  });

  it('gives every WSL club a starting price and leaves history empty', () => {
    for (const club of WSL_CLUBS) {
      expect(club.priceHistory).toEqual([]);
      expect(club.initialPrice).toBeGreaterThan(0);
      expect(club.valuationUsd).toBeGreaterThan(0);
      expect(club.totalShares).toBe(10_000_000);
      expect(club.initialPrice).toBe(Math.round((club.valuationUsd! / 10_000_000) * 1_000_000) / 1_000_000);
    }
  });

  it('retains standing and financial provenance', () => {
    expect(WSL_CLUBS.find((club) => club.id === 'CHEL')?.points).toBe(27);
    expect(WSL_CLUBS.find((club) => club.id === 'CHAR')?.finalRank).toBe(14);
    expect(WSL_CLUBS.find((club) => club.id === 'ARS')?.data).toMatchObject({
      financials2024_25: { revenueGbp: 21540000 },
      asOfDate: '2026-12-02',
    });
  });

  it('prices valued WSL clubs above the Swedish market scale', () => {
    const valued = WSL_CLUBS.filter((club) => club.initialPrice > 0);
    expect(valued.length).toBeGreaterThan(0);
    expect(Math.max(...valued.map((club) => club.initialPrice))).toBeGreaterThan(20);
    expect(WSL_CLUBS.find((club) => club.id === 'ARS')?.initialPrice).toBe(48);
  });

  it('uses the owner-supplied USD valuations as direct inputs', () => {
    const valuations = Object.fromEntries(WSL_CLUBS.map((club) => [club.id, club.valuationUsd]));
    expect(valuations).toEqual({
      CHEL: 500000000,
      ARS: 480000000,
      MANB: 450000000,
      MANR: 440000000,
      TOT: 340000000,
      LIV: 300000000,
      AST: 290000000,
      EVE: 270000000,
      WHM: 250000000,
      BRTN: 240000000,
      BIRM: 200000000,
      CRYS: 190000000,
      LCL: 180000000,
      CHAR: 170000000,
    });
    expect(WSL_CLUBS.every((club) => club.valuationSource === 'Futfex valuation'
      && club.data?.valuationMethod === 'Owner-supplied valuation (USD)')).toBe(true);
  });
});
