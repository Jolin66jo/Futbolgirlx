import type { Club } from '../types';

const SHARE_COUNT = 10_000_000;
const CLUB_COUNT = 20;

interface BrasilClubSource {
  id: string;
  name: string;
  label: string;
  valuationUsd: number;
  finalRank: number | null;
  played: number | null;
  wins: number | null;
  draws: number | null;
  losses: number | null;
  goalsFor: number | null;
  goalsAgainst: number | null;
  goalDifference: number | null;
  points: number | null;
  promoted: boolean;
}

const clubs: BrasilClubSource[] = [
  { id: 'SAOP', name: 'SAOP', label: 'n/a', valuationUsd: 50000000, finalRank: 1, played: 17, wins: 13, draws: 2, losses: 2, goalsFor: 31, goalsAgainst: 11, goalDifference: 20, points: 41, promoted: false },
  { id: 'CORI', name: 'CORI', label: 'n/a', valuationUsd: 50000000, finalRank: 2, played: 17, wins: 12, draws: 2, losses: 3, goalsFor: 42, goalsAgainst: 18, goalDifference: 24, points: 38, promoted: false },
  { id: 'PALM', name: 'PALM', label: 'n/a', valuationUsd: 45000000, finalRank: 3, played: 17, wins: 10, draws: 6, losses: 1, goalsFor: 32, goalsAgainst: 11, goalDifference: 21, points: 36, promoted: false },
  { id: 'FERR', name: 'FERR', label: 'n/a', valuationUsd: 22000000, finalRank: 4, played: 17, wins: 8, draws: 7, losses: 2, goalsFor: 23, goalsAgainst: 14, goalDifference: 9, points: 31, promoted: false },
  { id: 'FLAM', name: 'FLAM', label: 'n/a', valuationUsd: 45000000, finalRank: 5, played: 17, wins: 8, draws: 6, losses: 3, goalsFor: 29, goalsAgainst: 20, goalDifference: 9, points: 30, promoted: false },
  { id: 'BAHI', name: 'BAHI', label: 'n/a', valuationUsd: 35000000, finalRank: 6, played: 17, wins: 8, draws: 5, losses: 4, goalsFor: 30, goalsAgainst: 21, goalDifference: 9, points: 29, promoted: false },
  { id: 'CRZR', name: 'CRZR', label: 'n/a', valuationUsd: 35000000, finalRank: 7, played: 17, wins: 7, draws: 7, losses: 3, goalsFor: 30, goalsAgainst: 19, goalDifference: 11, points: 28, promoted: false },
  { id: 'GREM', name: 'GREM', label: 'n/a', valuationUsd: 30000000, finalRank: 8, played: 17, wins: 8, draws: 3, losses: 6, goalsFor: 23, goalsAgainst: 16, goalDifference: 7, points: 27, promoted: false },
  { id: 'INTR', name: 'INTR', label: 'n/a', valuationUsd: 35000000, finalRank: 9, played: 17, wins: 8, draws: 3, losses: 6, goalsFor: 21, goalsAgainst: 17, goalDifference: 4, points: 27, promoted: false },
  { id: 'BRAG', name: 'BRAG', label: 'n/a', valuationUsd: 22000000, finalRank: 10, played: 17, wins: 8, draws: 2, losses: 7, goalsFor: 30, goalsAgainst: 26, goalDifference: 4, points: 26, promoted: false },
  { id: 'FLUM', name: 'FLUM', label: 'n/a', valuationUsd: 30000000, finalRank: 11, played: 17, wins: 7, draws: 5, losses: 5, goalsFor: 23, goalsAgainst: 19, goalDifference: 4, points: 26, promoted: false },
  { id: 'SANT', name: 'SANT', label: 'n/a', valuationUsd: 30000000, finalRank: 12, played: 17, wins: 6, draws: 5, losses: 6, goalsFor: 22, goalsAgainst: 23, goalDifference: -1, points: 23, promoted: false },
  { id: 'ATMG', name: 'ATMG', label: 'n/a', valuationUsd: 30000000, finalRank: 13, played: 17, wins: 4, draws: 4, losses: 9, goalsFor: 17, goalsAgainst: 25, goalDifference: -8, points: 16, promoted: false },
  { id: 'MIXT', name: 'MIXT', label: 'n/a', valuationUsd: 20000000, finalRank: 14, played: 17, wins: 2, draws: 6, losses: 9, goalsFor: 10, goalsAgainst: 27, goalDifference: -17, points: 12, promoted: false },
  { id: 'JUVE', name: 'JUVE', label: 'n/a', valuationUsd: 22000000, finalRank: 15, played: 17, wins: 2, draws: 5, losses: 10, goalsFor: 9, goalsAgainst: 22, goalDifference: -13, points: 11, promoted: false },
  { id: 'AMMG', name: 'AMMG', label: 'n/a', valuationUsd: 20000000, finalRank: 16, played: 17, wins: 1, draws: 4, losses: 12, goalsFor: 9, goalsAgainst: 34, goalDifference: -25, points: 7, promoted: false },
  { id: 'VASC', name: 'VASC', label: 'n/a', valuationUsd: 25000000, finalRank: null, played: null, wins: null, draws: null, losses: null, goalsFor: null, goalsAgainst: null, goalDifference: null, points: null, promoted: true },
  { id: 'ITAB', name: 'ITAB', label: 'n/a', valuationUsd: 20000000, finalRank: null, played: null, wins: null, draws: null, losses: null, goalsFor: null, goalsAgainst: null, goalDifference: null, points: null, promoted: true },
  { id: 'MINB', name: 'MINB', label: 'n/a', valuationUsd: 20000000, finalRank: null, played: null, wins: null, draws: null, losses: null, goalsFor: null, goalsAgainst: null, goalDifference: null, points: null, promoted: true },
  { id: 'PIAU', name: 'PIAU', label: 'n/a', valuationUsd: 20000000, finalRank: null, played: null, wins: null, draws: null, losses: null, goalsFor: null, goalsAgainst: null, goalDifference: null, points: null, promoted: true },
];

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function positionAdjustment(rank: number | null): number {
  if (rank === null) return 0;
  return Math.round((0.06 * (CLUB_COUNT - 1 - (rank - 1) * 2)) / (CLUB_COUNT - 1) * 100_000) / 100_000;
}

export const BRASIL_CLUBS: Club[] = clubs.map((club) => {
  const basePrice = round6(club.valuationUsd / SHARE_COUNT);
  const adjustment = positionAdjustment(club.finalRank);
  return {
    kind: 'club',
    id: club.id,
    name: club.id,
    displayName: 'n/a',
    shortName: club.id,
    abbr: club.id,
    leagueId: 'brasil',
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
    brandColor: '#009C3B',
    brandColor2: '#FFDF00',
    basePrice,
    initialPrice: basePrice,
    anchorPrice: round6(basePrice * (1 + adjustment)),
    currentPrice: basePrice,
    totalShares: SHARE_COUNT,
    sharesAvailable: SHARE_COUNT,
    sharesHeld: 0,
    performanceScore: club.points === null ? 0.5 : club.points / 41,
    priceHistory: [],
    buzz: 0,
    played: club.played ?? 0,
    wins: club.wins ?? 0,
    draws: club.draws ?? 0,
    losses: club.losses ?? 0,
    goalsFor: club.goalsFor ?? 0,
    goalsAgainst: club.goalsAgainst ?? 0,
    points: club.points ?? 0,
    fixtures: [],
    keyPlayers: [],
    valuationUsd: club.valuationUsd,
    valuationSource: 'Futfex valuation',
    finalRank: club.finalRank,
    data: {
      promoted: club.promoted,
      goalDifference: club.goalDifference,
      season: '2026',
      asOfDate: '2026-12-09',
    },
  };
});

export const BRASIL_CLUBS_BY_ID: Record<string, Club> = Object.fromEntries(
  BRASIL_CLUBS.map((club) => [club.id, club]),
);
