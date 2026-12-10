import type { Club } from '../types';

const SHARE_COUNT = 10_000_000;

interface PremiereLigueClubSource {
  id: string;
  name: string;
  valuationUsd: number;
  finalRank: number | null;
  currentRank: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  promoted: boolean;
}

const clubs: PremiereLigueClubSource[] = [
  { id: 'LYON', name: 'LYON', valuationUsd: 700000000, finalRank: 1, currentRank: 1, played: 10, wins: 10, draws: 0, losses: 0, goalsFor: 54, goalsAgainst: 8, points: 30, promoted: false },
  { id: 'PARS', name: 'PARS', valuationUsd: 850000000, finalRank: 2, currentRank: 2, played: 10, wins: 8, draws: 1, losses: 1, goalsFor: 17, goalsAgainst: 6, points: 25, promoted: false },
  { id: 'PAFC', name: 'PAFC', valuationUsd: 150000000, finalRank: 3, currentRank: 3, played: 9, wins: 7, draws: 1, losses: 1, goalsFor: 23, goalsAgainst: 11, points: 22, promoted: false },
  { id: 'MARS', name: 'MARS', valuationUsd: 90000000, finalRank: 4, currentRank: 4, played: 10, wins: 4, draws: 4, losses: 2, goalsFor: 12, goalsAgainst: 15, points: 16, promoted: false },
  { id: 'NANT', name: 'NANT', valuationUsd: 80000000, finalRank: 5, currentRank: 5, played: 10, wins: 4, draws: 3, losses: 3, goalsFor: 14, goalsAgainst: 11, points: 15, promoted: false },
  { id: 'FLEU', name: 'FLEU', valuationUsd: 75000000, finalRank: 6, currentRank: 6, played: 10, wins: 4, draws: 3, losses: 3, goalsFor: 19, goalsAgainst: 17, points: 15, promoted: false },
  { id: 'STRA', name: 'STRA', valuationUsd: 70000000, finalRank: 7, currentRank: 7, played: 10, wins: 3, draws: 2, losses: 5, goalsFor: 17, goalsAgainst: 21, points: 11, promoted: false },
  { id: 'MONT', name: 'MONT', valuationUsd: 65000000, finalRank: 8, currentRank: 8, played: 10, wins: 2, draws: 3, losses: 5, goalsFor: 10, goalsAgainst: 16, points: 9, promoted: false },
  { id: 'HAVR', name: 'HAVR', valuationUsd: 55000000, finalRank: 9, currentRank: 9, played: 10, wins: 2, draws: 3, losses: 5, goalsFor: 9, goalsAgainst: 21, points: 9, promoted: false },
  { id: 'TOUL', name: 'TOUL', valuationUsd: 60000000, finalRank: null, currentRank: 10, played: 10, wins: 1, draws: 3, losses: 6, goalsFor: 10, goalsAgainst: 31, points: 6, promoted: true },
  { id: 'SMAL', name: 'SMAL', valuationUsd: 50000000, finalRank: null, currentRank: 11, played: 9, wins: 1, draws: 0, losses: 8, goalsFor: 5, goalsAgainst: 16, points: 3, promoted: true },
  { id: 'LENS', name: 'LENS', valuationUsd: 60000000, finalRank: 12, currentRank: 12, played: 10, wins: 0, draws: 3, losses: 7, goalsFor: 7, goalsAgainst: 24, points: 3, promoted: false },
];

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function positionAdjustment(rank: number | null): number {
  if (rank === null) return 0;
  return Math.round((0.06 * (11 - (rank - 1) * 2)) / 11 * 100_000) / 100_000;
}

export const PREMIERE_LIGUE_CLUBS: Club[] = clubs.map((club) => {
  const basePrice = round6(club.valuationUsd / SHARE_COUNT);
  const adjustment = positionAdjustment(club.finalRank);
  return {
    kind: 'club',
    id: club.id,
    name: club.id,
    displayName: 'n/a',
    shortName: club.id,
    abbr: club.id,
    leagueId: 'premiere-ligue',
    city: 'n/a',
    cityPopulation: null,
    stadiumCityPopulation: null,
    stadium: null,
    stadiumCapacity: null,
    stadiumAddress: null,
    sponsor: 'n/a',
    foundedYear: null,
    avgAttendance: null,
    statusNote: null,
    brandColor: '#1D4ED8',
    brandColor2: '#EF4444',
    basePrice,
    initialPrice: basePrice,
    anchorPrice: round6(basePrice * (1 + adjustment)),
    currentPrice: basePrice,
    totalShares: SHARE_COUNT,
    sharesAvailable: SHARE_COUNT,
    sharesHeld: 0,
    performanceScore: club.points / 30,
    priceHistory: [],
    buzz: 0,
    played: club.played,
    wins: club.wins,
    draws: club.draws,
    losses: club.losses,
    goalsFor: club.goalsFor,
    goalsAgainst: club.goalsAgainst,
    points: club.points,
    fixtures: [],
    keyPlayers: [],
    valuationUsd: club.valuationUsd,
    valuationSource: 'Futfex valuation',
    firstSeason: null,
    finalRank: club.finalRank,
    data: {
      currentRank: club.currentRank,
      promoted: club.promoted,
      season: '2025-26',
    },
  };
});

export const PREMIERE_LIGUE_CLUBS_BY_ID: Record<string, Club> = Object.fromEntries(
  PREMIERE_LIGUE_CLUBS.map((club) => [club.id, club]),
);
