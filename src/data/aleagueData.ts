import type { Club } from '../types';

const SHARE_COUNT = 10_000_000;

interface ALeagueClubSource {
  id: string;
  label: string;
  valuationUsd: number;
}

const clubs: ALeagueClubSource[] = [
  { id: 'MELC', label: 'Melbourne', valuationUsd: 40000000 },
  { id: 'MELV', label: 'Melbourne', valuationUsd: 35000000 },
  { id: 'SYDN', label: 'Sydney', valuationUsd: 35000000 },
  { id: 'WELL', label: 'Wellington', valuationUsd: 30000000 },
  { id: 'BRIS', label: 'Brisbane', valuationUsd: 28000000 },
  { id: 'WSYD', label: 'Sydney', valuationUsd: 27000000 },
  { id: 'ADEL', label: 'Adelaide', valuationUsd: 26000000 },
  { id: 'PERT', label: 'Perth', valuationUsd: 24000000 },
  { id: 'CCST', label: 'Central Coast', valuationUsd: 22000000 },
  { id: 'NEWC', label: 'Newcastle', valuationUsd: 22000000 },
  { id: 'CANB', label: 'Canberra', valuationUsd: 22000000 },
];

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

export const ALEAGUE_CLUBS: Club[] = clubs.map((club) => {
  const basePrice = round6(club.valuationUsd / SHARE_COUNT);
  return {
    kind: 'club',
    id: club.id,
    name: club.id,
    displayName: club.label,
    shortName: club.id,
    abbr: club.id,
    leagueId: 'a-league-women',
    city: club.label,
    cityPopulation: null,
    stadiumCityPopulation: null,
    stadium: null,
    stadiumCapacity: null,
    stadiumAddress: null,
    sponsor: 'n/a',
    foundedYear: null,
    avgAttendance: null,
    statusNote: null,
    brandColor: '#22C55E',
    brandColor2: '#FFFFFF',
    basePrice,
    initialPrice: basePrice,
    anchorPrice: basePrice,
    currentPrice: basePrice,
    totalShares: SHARE_COUNT,
    sharesAvailable: SHARE_COUNT,
    sharesHeld: 0,
    performanceScore: 0.5,
    priceHistory: [],
    buzz: 0,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    fixtures: [],
    keyPlayers: [],
    valuationUsd: club.valuationUsd,
    valuationSource: 'Futfex valuation',
    finalRank: null,
    data: {
      season: '2025-26',
      asOfDate: '2026-12-09',
    },
  };
});
