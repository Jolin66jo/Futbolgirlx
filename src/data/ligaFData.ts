import type { Club } from '../types';

const SHARE_COUNT = 10_000_000;

interface LigaFClubSource {
  id: string;
  label: string;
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

const clubs: LigaFClubSource[] = [
  { id:'BARC', label: 'n/a', valuationUsd:900000000, finalRank:1, currentRank:1, played:12, wins:10, draws:1, losses:1, goalsFor:48, goalsAgainst:6, points:31, promoted:false },
  { id:'MADR', label: 'n/a', valuationUsd:600000000, finalRank:2, currentRank:2, played:12, wins:8, draws:3, losses:1, goalsFor:31, goalsAgainst:22, points:27, promoted:false },
  { id:'ATLM', label: 'n/a', valuationUsd:180000000, finalRank:5, currentRank:3, played:12, wins:8, draws:1, losses:3, goalsFor:27, goalsAgainst:14, points:25, promoted:false },
  { id:'MCFF', label: 'n/a', valuationUsd:60000000, finalRank:9, currentRank:4, played:12, wins:6, draws:2, losses:4, goalsFor:21, goalsAgainst:24, points:20, promoted:false },
  { id:'BILB', label: 'n/a', valuationUsd:110000000, finalRank:7, currentRank:5, played:12, wins:5, draws:4, losses:3, goalsFor:17, goalsAgainst:18, points:19, promoted:false },
  { id:'ESPY', label: 'n/a', valuationUsd:75000000, finalRank:11, currentRank:6, played:12, wins:5, draws:3, losses:4, goalsFor:17, goalsAgainst:14, points:18, promoted:false },
  { id:'TEN', label: 'n/a', valuationUsd:65000000, finalRank:4, currentRank:7, played:11, wins:5, draws:2, losses:4, goalsFor:17, goalsAgainst:18, points:17, promoted:false },
  { id:'LOGR', label: 'n/a', valuationUsd:50000000, finalRank:14, currentRank:8, played:12, wins:5, draws:1, losses:6, goalsFor:17, goalsAgainst:17, points:16, promoted:false },
  { id:'SANS', label: 'n/a', valuationUsd:100000000, finalRank:3, currentRank:9, played:12, wins:4, draws:4, losses:4, goalsFor:15, goalsAgainst:19, points:16, promoted:false },
  { id:'CORU', label: 'n/a', valuationUsd:65000000, finalRank:12, currentRank:10, played:12, wins:3, draws:3, losses:6, goalsFor:13, goalsAgainst:16, points:12, promoted:false },
  { id:'EIB', label: 'n/a', valuationUsd:55000000, finalRank:13, currentRank:11, played:12, wins:3, draws:3, losses:6, goalsFor:12, goalsAgainst:18, points:12, promoted:false },
  { id:'BADA', label: 'n/a', valuationUsd:55000000, finalRank:10, currentRank:12, played:12, wins:3, draws:3, losses:6, goalsFor:14, goalsAgainst:24, points:12, promoted:false },
  { id:'GRAN', label: 'n/a', valuationUsd:70000000, finalRank:6, currentRank:13, played:12, wins:3, draws:3, losses:6, goalsFor:10, goalsAgainst:21, points:12, promoted:false },
  { id:'ALAV', label: 'n/a', valuationUsd:60000000, finalRank:null, currentRank:14, played:11, wins:3, draws:2, losses:6, goalsFor:9, goalsAgainst:17, points:11, promoted:true },
  { id:'SEV', label: 'n/a', valuationUsd:85000000, finalRank:8, currentRank:15, played:12, wins:2, draws:4, losses:6, goalsFor:12, goalsAgainst:19, points:10, promoted:false },
  { id:'VALE', label: 'n/a', valuationUsd:90000000, finalRank:null, currentRank:16, played:12, wins:2, draws:1, losses:9, goalsFor:8, goalsAgainst:21, points:7, promoted:true },
];

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function positionAdjustment(rank: number | null): number {
  if (rank === null) return 0;
  return Math.round((0.06 * (15 - (rank - 1) * 2)) / 15 * 100_000) / 100_000;
}

export const LIGAF_CLUBS: Club[] = clubs.map((club) => {
  const basePrice = round6(club.valuationUsd / SHARE_COUNT);
  const adjustment = positionAdjustment(club.finalRank);
  return {
    kind:'club',
    id:club.id,
    name: club.id,
    displayName: 'n/a',
    shortName:club.id,
    abbr:club.id,
    leagueId:'liga-f',
    city: 'n/a',
    stadium:'n/a',
    stadiumCapacity:null,
    stadiumAddress: 'n/a',
    sponsor:'n/a',
    foundedYear:null,
    avgAttendance:null,
    statusNote:null,
    brandColor:'#A50044',
    brandColor2:'#FFFFFF',
    basePrice,
    initialPrice:basePrice,
    anchorPrice:round6(basePrice * (1 + adjustment)),
    currentPrice:basePrice,
    totalShares:SHARE_COUNT,
    sharesAvailable:SHARE_COUNT,
    sharesHeld:0,
    performanceScore:club.points / 31,
    priceHistory:[],
    buzz:0,
    played:club.played,
    wins:club.wins,
    draws:club.draws,
    losses:club.losses,
    goalsFor:club.goalsFor,
    goalsAgainst:club.goalsAgainst,
    points:club.points,
    fixtures:[],
    keyPlayers:[],
    valuationUsd:club.valuationUsd,
    valuationSource:'Futfex valuation',
    firstSeason:null,
    finalRank:club.finalRank,
    data:{
      currentRank:club.currentRank,
      promoted:club.promoted,
      season:'2026-27',
      valuationMethod:'Owner-supplied valuation (USD)',
      source:'Supplied by project owner',
      asOfDate:'2026-12-07',
    },
  };
});

export const LIGAF_CLUBS_BY_ID: Record<string, Club> = Object.fromEntries(
  LIGAF_CLUBS.map((club) => [club.id, club]),
);
