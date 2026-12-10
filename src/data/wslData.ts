import type { Club } from '../types';

const SHARE_COUNT = 10_000_000;
const RANK_ADJUSTMENT = 0.06;

interface WslClubSource {
  id: string;
  name: string;
  city: string;
  stadium: string;
  stadiumCapacity: number;
  stadiumOwner: string;
  stadiumStatus: 'owned' | 'leased';
  sharedWith: string;
  ownershipStructure: string;
  menClubLink: string;
  minorityInvestors: string;
  rank: number | null;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  priorRank: number | null;
  priorPoints: number | null;
  titles: number;
  promoted: boolean;
  revenueGbp: number | null;
  wageBillGbp: number | null;
  netResultGbp: number | null;
  valuationUsd: number;
  valuationMethod: string;
  notes: string;
}

const clubs: WslClubSource[] = [
  { id: 'CHEL', name: 'CHEL', city:'London (Fulham)', stadium:'Stamford Bridge', stadiumCapacity:40044, stadiumOwner:'n/a', stadiumStatus:'owned', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:1, points:27, wins:8, draws:3, losses:0, goalsFor:24, goalsAgainst:0, priorRank:3, priorPoints:49, titles:8, promoted:false, revenueGbp:21_310_000, wageBillGbp:14_520_000, netResultGbp:-17_100_000, valuationUsd:500000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'Moved league games to Stamford Bridge; Kingsmeadow purchased for £12.08m.' },
  { id: 'MANB', name: 'MANB', city:'Manchester (Bradford)', stadium:'Joie Stadium', stadiumCapacity:7000, stadiumOwner:'n/a', stadiumStatus:'owned', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:2, points:25, wins:8, draws:1, losses:2, goalsFor:14, goalsAgainst:0, priorRank:1, priorPoints:55, titles:2, promoted:false, revenueGbp:10_620_000, wageBillGbp:8_490_000, netResultGbp:-2_830_000, valuationUsd:450000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'Purpose-built senior venue.' },
  { id: 'LCL', name: 'LCL', city:'London (Bromley)', stadium:'Hayes Lane', stadiumCapacity:5000, stadiumOwner:'n/a', stadiumStatus:'leased', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:3, points:23, wins:7, draws:2, losses:2, goalsFor:17, goalsAgainst:0, priorRank:6, priorPoints:27, titles:0, promoted:true, revenueGbp:902_000, wageBillGbp:null, netResultGbp:-10_600_000, valuationUsd:180000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'Promoted for 2026–27.' },
  { id: 'MANR', name: 'MANR', city:'Leigh / Manchester', stadium:'Progress With Unity Stadium', stadiumCapacity:12000, stadiumOwner:'n/a', stadiumStatus:'leased', sharedWith:'n/a', ownershipStructure:'Public Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:4, points:21, wins:6, draws:3, losses:2, goalsFor:2, goalsAgainst:0, priorRank:4, priorPoints:43, titles:0, promoted:false, revenueGbp:10_740_000, wageBillGbp:5_880_000, netResultGbp:397_000, valuationUsd:440000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'' },
  { id: 'TOT', name: 'TOT', city:'London (Leyton / Tottenham)', stadium:'Brisbane Road', stadiumCapacity:9271, stadiumOwner:'n/a', stadiumStatus:'leased', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:5, points:20, wins:6, draws:2, losses:3, goalsFor:9, goalsAgainst:0, priorRank:5, priorPoints:36, titles:0, promoted:false, revenueGbp:4_410_000, wageBillGbp:4_300_000, netResultGbp:-2_830_000, valuationUsd:340000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'' },
  { id: 'ARS', name: 'ARS', city:'London (Holloway)', stadium:'Emirates Stadium', stadiumCapacity:60704, stadiumOwner:'n/a', stadiumStatus:'owned', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:6, points:15, wins:3, draws:6, losses:2, goalsFor:0, goalsAgainst:0, priorRank:2, priorPoints:51, titles:3, promoted:false, revenueGbp:21_540_000, wageBillGbp:11_320_000, netResultGbp:22_000, valuationUsd:480000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'' },
  { id: 'BRTN', name: 'BRTN', city:'Crawley', stadium:'Broadfield Stadium', stadiumCapacity:6134, stadiumOwner:'n/a', stadiumStatus:'leased', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:7, points:14, wins:4, draws:2, losses:5, goalsFor:1, goalsAgainst:0, priorRank:7, priorPoints:26, titles:0, promoted:false, revenueGbp:1_340_000, wageBillGbp:5_000_000, netResultGbp:-7_290_000, valuationUsd:240000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'' },
  { id: 'AST', name: 'AST', city:'Birmingham (Aston)', stadium:'Villa Park', stadiumCapacity:42640, stadiumOwner:'n/a', stadiumStatus:'owned', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:8, points:14, wins:3, draws:5, losses:3, goalsFor:-5, goalsAgainst:0, priorRank:9, priorPoints:20, titles:0, promoted:false, revenueGbp:null, wageBillGbp:7_650_000, netResultGbp:null, valuationUsd:290000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'Revenue is consolidated in the group accounts.' },
  { id: 'WHM', name: 'WHM', city:'London (Dagenham)', stadium:'Victoria Road', stadiumCapacity:6078, stadiumOwner:'n/a', stadiumStatus:'leased', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:9, points:13, wins:4, draws:1, losses:6, goalsFor:-8, goalsAgainst:0, priorRank:10, priorPoints:19, titles:0, promoted:false, revenueGbp:null, wageBillGbp:null, netResultGbp:null, valuationUsd:250000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'' },
  { id: 'LIV', name: 'LIV', city:'St Helens', stadium:'BrewDog Stadium', stadiumCapacity:18000, stadiumOwner:'n/a', stadiumStatus:'leased', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:10, points:12, wins:3, draws:3, losses:5, goalsFor:1, goalsAgainst:0, priorRank:11, priorPoints:17, titles:2, promoted:false, revenueGbp:6_130_000, wageBillGbp:3_120_000, netResultGbp:168_000, valuationUsd:300000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'' },
  { id: 'EVE', name: 'EVE', city:'Liverpool (Walton)', stadium:'Goodison Park', stadiumCapacity:39414, stadiumOwner:'n/a', stadiumStatus:'owned', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:11, points:12, wins:3, draws:3, losses:5, goalsFor:-3, goalsAgainst:0, priorRank:8, priorPoints:23, titles:0, promoted:false, revenueGbp:2_930_000, wageBillGbp:2_870_000, netResultGbp:-1_280_000, valuationUsd:270000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'Permanent Goodison Park move.' },
  { id: 'BIRM', name: 'BIRM', city:'Birmingham (Bordesley)', stadium:"St Andrew's @ Knighthead Park", stadiumCapacity:29902, stadiumOwner:'n/a', stadiumStatus:'owned', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:12, points:6, wins:1, draws:3, losses:7, goalsFor:-12, goalsAgainst:0, priorRank:null, priorPoints:null, titles:0, promoted:true, revenueGbp:6_100_000, wageBillGbp:2_470_000, netResultGbp:141_000, valuationUsd:200000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'2025–26 WSL 2 champions.' },
  { id: 'CRYS', name: 'CRYS', city:'London (Sutton)', stadium:'360 Engage Stadium', stadiumCapacity:7032, stadiumOwner:'n/a', stadiumStatus:'leased', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:13, points:6, wins:2, draws:3, losses:6, goalsFor:-15, goalsAgainst:0, priorRank:null, priorPoints:null, titles:0, promoted:true, revenueGbp:1_320_000, wageBillGbp:null, netResultGbp:-1_990_000, valuationUsd:190000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'2025–26 WSL 2 runners-up.' },
  { id: 'CHAR', name: 'CHAR', city:'London (Charlton)', stadium:'The Valley', stadiumCapacity:27111, stadiumOwner:'n/a', stadiumStatus:'owned', sharedWith:'n/a', ownershipStructure:'Limited Company', menClubLink:'n/a', minorityInvestors:'n/a', rank:14, points:1, wins:0, draws:1, losses:10, goalsFor:-25, goalsAgainst:0, priorRank:null, priorPoints:null, titles:0, promoted:true, revenueGbp:null, wageBillGbp:null, netResultGbp:null, valuationUsd:170000000, valuationMethod:'Owner-supplied valuation (USD)', notes:'2025–26 WSL 2 play-off winners.' },
];

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function positionAdjustment(rank: number | null): number {
  if (rank === null) return 0;
  return Math.round((RANK_ADJUSTMENT * (13 - (rank - 1) * 2)) / 13 * 100_000) / 100_000;
}

export const WSL_CLUBS: Club[] = clubs.map((club) => {
  const valuationUsd = club.valuationUsd;
  const basePrice = valuationUsd ? round6(valuationUsd / SHARE_COUNT) : 0;
  const adjustment = positionAdjustment(club.rank);
  return {
    kind:'club',
    id:club.id,
    name: club.id,
    displayName:club.city,
    shortName:club.id,
    abbr:club.id,
    leagueId:'wsl',
    city:club.city,
    cityPopulation:undefined,
    stadiumCityPopulation:undefined,
    stadium:club.stadium,
    stadiumCapacity:club.stadiumCapacity,
    stadiumAddress:club.city,
    sponsor:'n/a',
    foundedYear:null,
    avgAttendance:null,
    statusNote:null,
    brandColor:'#063B9D',
    brandColor2:'#FFFFFF',
    basePrice,
    initialPrice:basePrice,
    anchorPrice:round6(basePrice * (1 + adjustment)),
    currentPrice:basePrice,
    totalShares:SHARE_COUNT,
    sharesAvailable:SHARE_COUNT,
    sharesHeld:0,
    performanceScore:club.points / 27,
    priceHistory:[],
    buzz:0,
    played:11,
    wins:club.wins,
    draws:club.draws,
    losses:club.losses,
    goalsFor:club.goalsFor,
    goalsAgainst:club.goalsAgainst,
    points:club.points,
    fixtures:[],
    keyPlayers:[],
    valuationUsd,
    valuationSource:'Futfex valuation',
    finalRank:club.rank,
    data:{
      promoted:club.promoted,
      priorRank:club.priorRank,
      priorPoints:club.priorPoints,
      titles:club.titles,
      financials2024_25:{
        revenueGbp:club.revenueGbp,
        wageBillGbp:club.wageBillGbp,
        netResultGbp:club.netResultGbp,
      },
      valuationMethod:club.valuationMethod,
      source:'Supplied by project owner',
      asOfDate:'2026-12-02',
      notes:club.notes,
    },
  };
});

export const WSL_CLUBS_BY_ID: Record<string, Club> = Object.fromEntries(
  WSL_CLUBS.map((club) => [club.id, club]),
);
