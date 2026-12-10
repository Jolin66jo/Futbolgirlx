import type { Club } from '../types';

const SHARE_COUNT = 10_000_000;
const CLUB_COUNT = 17;

interface LigamxClubSource {
  id: string;
  name: string;
  label: string;
  valuationUsd: number;
  finalRank: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

const clubs: LigamxClubSource[] = [
  { id: 'AMER', name: 'AMER', label: 'n/a', valuationUsd: 90000000, finalRank: 1, played: 34, wins: 25, draws: 5, losses: 4, goalsFor: 100, goalsAgainst: 35, goalDifference: 65, points: 80 },
  { id: 'UANL', name: 'UANL', label: 'n/a', valuationUsd: 90000000, finalRank: 2, played: 34, wins: 24, draws: 7, losses: 3, goalsFor: 101, goalsAgainst: 24, goalDifference: 77, points: 79 },
  { id: 'PACH', name: 'PACH', label: 'n/a', valuationUsd: 60000000, finalRank: 3, played: 34, wins: 24, draws: 6, losses: 4, goalsFor: 106, goalsAgainst: 35, goalDifference: 71, points: 78 },
  { id: 'MTY', name: 'MTY', label: 'n/a', valuationUsd: 90000000, finalRank: 4, played: 34, wins: 22, draws: 6, losses: 6, goalsFor: 77, goalsAgainst: 32, goalDifference: 45, points: 72 },
  { id: 'TOLU', name: 'TOLU', label: 'n/a', valuationUsd: 55000000, finalRank: 5, played: 34, wins: 20, draws: 8, losses: 6, goalsFor: 73, goalsAgainst: 43, goalDifference: 30, points: 68 },
  { id: 'GUAD', name: 'GUAD', label: 'n/a', valuationUsd: 80000000, finalRank: 6, played: 34, wins: 19, draws: 10, losses: 5, goalsFor: 56, goalsAgainst: 30, goalDifference: 26, points: 67 },
  { id: 'CAZL', name: 'CAZL', label: 'n/a', valuationUsd: 60000000, finalRank: 7, played: 34, wins: 17, draws: 8, losses: 9, goalsFor: 80, goalsAgainst: 46, goalDifference: 34, points: 59 },
  { id: 'JUAR', name: 'JUAR', label: 'n/a', valuationUsd: 35000000, finalRank: 8, played: 34, wins: 15, draws: 11, losses: 8, goalsFor: 51, goalsAgainst: 35, goalDifference: 16, points: 56 },
  { id: 'SLP', name: 'SLP', label: 'n/a', valuationUsd: 35000000, finalRank: 9, played: 34, wins: 13, draws: 7, losses: 14, goalsFor: 44, goalsAgainst: 59, goalDifference: -15, points: 46 },
  { id: 'UNAM', name: 'UNAM', label: 'n/a', valuationUsd: 55000000, finalRank: 10, played: 34, wins: 13, draws: 6, losses: 15, goalsFor: 58, goalsAgainst: 61, goalDifference: -3, points: 45 },
  { id: 'LEON', name: 'LEON', label: 'n/a', valuationUsd: 45000000, finalRank: 11, played: 34, wins: 12, draws: 7, losses: 15, goalsFor: 64, goalsAgainst: 68, goalDifference: -4, points: 43 },
  { id: 'TIJU', name: 'TIJU', label: 'n/a', valuationUsd: 35000000, finalRank: 12, played: 34, wins: 12, draws: 7, losses: 15, goalsFor: 50, goalsAgainst: 56, goalDifference: -6, points: 43 },
  { id: 'ATLS', name: 'ATLS', label: 'n/a', valuationUsd: 45000000, finalRank: 13, played: 34, wins: 9, draws: 7, losses: 18, goalsFor: 50, goalsAgainst: 73, goalDifference: -23, points: 34 },
  { id: 'TORR', name: 'TORR', label: 'n/a', valuationUsd: 35000000, finalRank: 14, played: 34, wins: 5, draws: 6, losses: 23, goalsFor: 33, goalsAgainst: 69, goalDifference: -36, points: 21 },
  { id: 'MAZA', name: 'MAZA', label: 'n/a', valuationUsd: 30000000, finalRank: 15, played: 34, wins: 5, draws: 5, losses: 24, goalsFor: 28, goalsAgainst: 85, goalDifference: -57, points: 20 },
  { id: 'QUER', name: 'QUER', label: 'n/a', valuationUsd: 30000000, finalRank: 16, played: 34, wins: 4, draws: 6, losses: 24, goalsFor: 28, goalsAgainst: 96, goalDifference: -68, points: 18 },
  { id: 'PUEB', name: 'PUEB', label: 'n/a', valuationUsd: 35000000, finalRank: 17, played: 34, wins: 4, draws: 5, losses: 25, goalsFor: 19, goalsAgainst: 89, goalDifference: -70, points: 17 },
  { id: 'NECA', name: 'NECA', label: 'n/a', valuationUsd: 30000000, finalRank: 18, played: 34, wins: 3, draws: 3, losses: 28, goalsFor: 20, goalsAgainst: 102, goalDifference: -82, points: 12 },
];

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function positionAdjustment(rank: number): number {
  return Math.round((0.06 * (CLUB_COUNT - (rank - 1) * 2)) / CLUB_COUNT * 100_000) / 100_000;
}

export const LIGAMX_CLUBS: Club[] = clubs.map((club) => {
  const basePrice = round6(club.valuationUsd / SHARE_COUNT);
  const adjustment = positionAdjustment(club.finalRank);
  return {
    kind: 'club',
    id: club.id,
    name: club.id,
    displayName: 'n/a',
    shortName: club.id,
    abbr: club.id,
    leagueId: 'liga-mx-femenil',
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
    brandColor: '#10B981',
    brandColor2: '#FFFFFF',
    basePrice,
    initialPrice: basePrice,
    anchorPrice: round6(basePrice * (1 + adjustment)),
    currentPrice: basePrice,
    totalShares: SHARE_COUNT,
    sharesAvailable: SHARE_COUNT,
    sharesHeld: 0,
    performanceScore: club.points / 80,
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
    finalRank: club.finalRank,
    data: {
      goalDifference: club.goalDifference,
      season: '2025-26',
      asOfDate: '2026-12-09',
    },
  };
});

export const LIGAMX_CLUBS_BY_ID: Record<string, Club> = Object.fromEntries(
  LIGAMX_CLUBS.map((club) => [club.id, club]),
);
