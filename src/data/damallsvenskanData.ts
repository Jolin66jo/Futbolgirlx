import type { Club } from '../types';

const SHARE_COUNT = 10_000_000;
const RANK_ADJUSTMENT = 0.06;

const STADIUM_CAPACITIES: Record<string, number> = {
  HIS: 6500,
  HAM: 3700,
  MAL: 26500,
  SOL: 5200,
  KRI: 3080,
  VIT: 3000,
  BRO: 5000,
  DJU: 14417,
  ESK: 7800,
  PIT: 6500,
  NOR: 17234,
  ROS: 5700,
  BRS: 14500,
  GOT: 4000,
};

const ALTERNATE_STADIUMS: Record<string, string[]> = {
  HAM: ['3Arena (30,000 capacity)'],
  MAL: ['Eleda Stadion (22,500 capacity)'],
  GOT: ['Gamla Ullevi (18,416 capacity)'],
};

const SECONDARY_STADIUMS: Record<string, string[]> = {
  KRI: ['Vilans IP'],
};

interface Season2026 {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  rank: number;
  outcome: string;
}

interface SwedishClub {
  id: string;
  name: string;
  city: string;
  stadium: string;
  cityPopulation: number;
  stadiumCityPopulation: number;
  stadiumStatus: string;
  stadiumOwner: string;
  ownershipStructure: string;
  menClubLink: string;
  status2027: 'returning' | 'reinstated' | 'promoted';
  clubRevenue2025Tkr: number | null;
  womensRevenue2025Tkr: number | null;
  womensResult2025Tkr: number | null;
  clubEquityTkr: number | null;
  valuationUsd: number;
  valuationMethod: string;
  source: string;
  notes: string;
  season2026: Season2026 | null;
}

const clubs: SwedishClub[] = [
  {
    id: 'HIS', name: 'HIS', city: 'Gothenburg', stadium: 'Bravida Arena',
    cityPopulation: 613278, stadiumCityPopulation: 613278, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: null,
    womensRevenue2025Tkr: 43518, womensResult2025Tkr: -1130, clubEquityTkr: 259,
    valuationUsd: 35000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner',
    notes: 'Club-wide revenue was supplied only as a bracket (100,000-499,999 tkr).',
    season2026: { played: 26, wins: 23, draws: 2, losses: 1, goalsFor: 82, goalsAgainst: 16, points: 71, rank: 1, outcome: 'Champions; UEFA Women’s Champions League' },
  },
  {
    id: 'HAM', name: 'HAM', city: 'Stockholm', stadium: 'Hammarby IP',
    cityPopulation: 999239, stadiumCityPopulation: 999239, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: 414319,
    womensRevenue2025Tkr: 32325, womensResult2025Tkr: -13888, clubEquityTkr: 113259,
    valuationUsd: 33000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner',
    notes: '51.24% voting control held by the members’ association.',
    season2026: { played: 26, wins: 21, draws: 2, losses: 3, goalsFor: 64, goalsAgainst: 13, points: 65, rank: 2, outcome: 'UEFA Women’s Champions League' },
  },
  {
    id: 'MAL', name: 'MAL', city: 'Malmö', stadium: 'Malmö Stadion',
    cityPopulation: 367924, stadiumCityPopulation: 367924, stadiumStatus: 'owned',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: 543284,
    womensRevenue2025Tkr: 5591, womensResult2025Tkr: -25320, clubEquityTkr: 675062,
    valuationUsd: 30000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner', notes: '',
    season2026: { played: 26, wins: 13, draws: 9, losses: 4, goalsFor: 48, goalsAgainst: 20, points: 48, rank: 3, outcome: 'UEFA Women’s Champions League' },
  },
  {
    id: 'SOL', name: 'SOL', city: 'Stockholm', stadium: 'Skytteholms IP',
    cityPopulation: 999239, stadiumCityPopulation: 86435, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: 260339,
    womensRevenue2025Tkr: 2448, womensResult2025Tkr: -17844, clubEquityTkr: 32828,
    valuationUsd: 24000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner', notes: '',
    season2026: { played: 26, wins: 13, draws: 5, losses: 8, goalsFor: 48, goalsAgainst: 37, points: 44, rank: 4, outcome: '' },
  },
  {
    id: 'KRI', name: 'KRI', city: 'Kristianstad', stadium: 'Kristianstads Fotbollsarena',
    cityPopulation: 86293, stadiumCityPopulation: 86293, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: 14396,
    womensRevenue2025Tkr: 14396, womensResult2025Tkr: 915, clubEquityTkr: 1202,
    valuationUsd: 22000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner', notes: '',
    season2026: { played: 26, wins: 11, draws: 5, losses: 10, goalsFor: 44, goalsAgainst: 40, points: 38, rank: 5, outcome: '' },
  },
  {
    id: 'VIT', name: 'VIT', city: 'Vittsjö (Hässleholm Municipality)', stadium: 'Vittsjö IP',
    cityPopulation: 1792, stadiumCityPopulation: 52148, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: 11935,
    womensRevenue2025Tkr: 11935, womensResult2025Tkr: 29, clubEquityTkr: 347,
    valuationUsd: 18000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner', notes: '',
    season2026: { played: 26, wins: 10, draws: 6, losses: 10, goalsFor: 35, goalsAgainst: 37, points: 36, rank: 6, outcome: '' },
  },
  {
    id: 'BRO', name: 'BRO', city: 'Stockholm', stadium: 'Grimsta IP',
    cityPopulation: 999239, stadiumCityPopulation: 999239, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: null,
    womensRevenue2025Tkr: 4405, womensResult2025Tkr: -7528, clubEquityTkr: 72031,
    valuationUsd: 17000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner', notes: 'Club-wide revenue not public.',
    season2026: { played: 26, wins: 11, draws: 2, losses: 13, goalsFor: 39, goalsAgainst: 49, points: 35, rank: 7, outcome: '' },
  },
  {
    id: 'DJU', name: 'DJU', city: 'Stockholm', stadium: 'Stockholm Olympic Stadium',
    cityPopulation: 999239, stadiumCityPopulation: 999239, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: 266293,
    womensRevenue2025Tkr: 9355, womensResult2025Tkr: -15954, clubEquityTkr: 334038,
    valuationUsd: 22000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner', notes: '',
    season2026: { played: 26, wins: 10, draws: 4, losses: 12, goalsFor: 34, goalsAgainst: 40, points: 34, rank: 8, outcome: '' },
  },
  {
    id: 'ESK', name: 'ESK', city: 'Eskilstuna', stadium: 'Tunavallen',
    cityPopulation: 107405, stadiumCityPopulation: 107405, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: 8043,
    womensRevenue2025Tkr: 8043, womensResult2025Tkr: 982, clubEquityTkr: 1762,
    valuationUsd: 14000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner', notes: 'Played in Elitettan in 2025.',
    season2026: { played: 26, wins: 10, draws: 3, losses: 13, goalsFor: 23, goalsAgainst: 33, points: 33, rank: 9, outcome: '' },
  },
  {
    id: 'PIT', name: 'PIT', city: 'Piteå', stadium: 'LF Arena',
    cityPopulation: 42517, stadiumCityPopulation: 42517, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: 17510,
    womensRevenue2025Tkr: 17510, womensResult2025Tkr: -176, clubEquityTkr: 28,
    valuationUsd: 19000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner', notes: '',
    season2026: { played: 26, wins: 7, draws: 7, losses: 12, goalsFor: 29, goalsAgainst: 37, points: 28, rank: 10, outcome: '' },
  },
  {
    id: 'NOR', name: 'NOR', city: 'Norrköping', stadium: 'PlatinumCars Arena',
    cityPopulation: 144904, stadiumCityPopulation: 144904, stadiumStatus: 'owned',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'returning', clubRevenue2025Tkr: 138262,
    womensRevenue2025Tkr: 4255, womensResult2025Tkr: -13744, clubEquityTkr: 68028,
    valuationUsd: 13000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner', notes: '',
    season2026: { played: 26, wins: 6, draws: 10, losses: 10, goalsFor: 28, goalsAgainst: 39, points: 28, rank: 11, outcome: '' },
  },
  {
    id: 'ROS', name: 'ROS', city: 'Malmö', stadium: 'Malmö IP',
    cityPopulation: 367924, stadiumCityPopulation: 367924, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'reinstated',
    clubRevenue2025Tkr: 38924, womensRevenue2025Tkr: 38924, womensResult2025Tkr: -2122,
    clubEquityTkr: 118, valuationUsd: 28000000,
    valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner',
    notes: 'Finished 12th; reinstated by SvFF on 26 Nov 2026.',
    season2026: { played: 26, wins: 6, draws: 6, losses: 14, goalsFor: 24, goalsAgainst: 33, points: 24, rank: 12, outcome: 'Relegation playoff; reinstated for 2027' },
  },
  {
    id: 'BRS', name: 'BRS', city: 'Borås', stadium: 'Borås Arena',
    cityPopulation: 115533, stadiumCityPopulation: 115533, stadiumStatus: 'owned',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'promoted', clubRevenue2025Tkr: null,
    womensRevenue2025Tkr: null, womensResult2025Tkr: null, clubEquityTkr: 182500,
    valuationUsd: 15000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner',
    notes: 'Elitettan 2026 champions. Club-wide revenue was reported as “~250,000+” tkr and left blank in the source.',
    season2026: null,
  },
  {
    id: 'GOT', name: 'GOT', city: 'Gothenburg', stadium: 'Valhalla IP (Gamla Ullevi for major derbies)',
    cityPopulation: 613278, stadiumCityPopulation: 613278, stadiumStatus: 'leased',
    stadiumOwner: 'n/a', ownershipStructure: 'n/a',
    menClubLink: 'n/a', status2027: 'promoted', clubRevenue2025Tkr: 213500,
    womensRevenue2025Tkr: null, womensResult2025Tkr: null, clubEquityTkr: 61400,
    valuationUsd: 20000000, valuationMethod: 'Owner-supplied valuation (USD)',
    source: 'Supplied by project owner', notes: 'Elitettan 2026 runners-up.',
    season2026: null,
  },
];

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function makeHistory(price: number, seed: number): Club['priceHistory'] {
  const now = Date.now();
  return Array.from({ length: 30 }, (_, index) => {
    const elapsed = 29 - index;
    const wave = Math.sin(seed * 0.7 + index * 0.55);
    return {
      t: now - elapsed * 24 * 60 * 60 * 1000,
      p: round6(price * (1 + wave * 0.025)),
    };
  }).map((point, index, history) => (
    index === history.length - 1 ? { ...point, p: round6(price) } : point
  ));
}

function positionAdjustment(rank: number | null): number {
  if (rank === null) return 0;
  const adjustment = (RANK_ADJUSTMENT * (13 - (rank - 1) * 2)) / 13;
  return Math.round(adjustment * 100_000) / 100_000;
}

export const DAMALLSVENSKAN_CLUBS: Club[] = clubs.map((club, index) => {
  const season = club.season2026;
  const basePrice = round6(club.valuationUsd / SHARE_COUNT);
  const adjustment = positionAdjustment(season?.rank ?? null);
  const city = club.city;

  return {
    kind: 'club',
    id: club.id,
    name: club.id,
    displayName: city,
    shortName: club.id,
    abbr: club.id,
    leagueId: 'damallsvenskan',
    city,
    cityPopulation: club.cityPopulation,
    stadiumCityPopulation: club.stadiumCityPopulation,
    stadium: club.stadium,
    stadiumCapacity: STADIUM_CAPACITIES[club.id] ?? null,
    stadiumCapacityLabel: club.id === 'BRS' ? '14,500–16,284 capacity' : undefined,
    stadiumAddress: city,
    alternateStadiums: ALTERNATE_STADIUMS[club.id],
    secondaryStadiums: SECONDARY_STADIUMS[club.id],
    sponsor: 'n/a',
    foundedYear: null,
    avgAttendance: null,
    statusNote: null,
    brandColor: '#005293',
    brandColor2: '#FECB00',
    basePrice,
    initialPrice: basePrice,
    anchorPrice: round6(basePrice * (1 + adjustment)),
    currentPrice: basePrice,
    totalShares: SHARE_COUNT,
    sharesAvailable: SHARE_COUNT,
    sharesHeld: 0,
    performanceScore: season ? season.points / 71 : 0.5,
    priceHistory: makeHistory(basePrice, index + 1),
    buzz: 50,
    played: season?.played ?? 0,
    wins: season?.wins ?? 0,
    draws: season?.draws ?? 0,
    losses: season?.losses ?? 0,
    goalsFor: season?.goalsFor ?? 0,
    goalsAgainst: season?.goalsAgainst ?? 0,
    points: season?.points ?? 0,
    fixtures: [],
    keyPlayers: [],
    valuationUsd: club.valuationUsd,
    valuationSource: 'Futfex valuation',
    finalRank: season?.rank ?? null,
    data: {
      status2027: club.status2027,
      stadiumStatus: club.stadiumStatus,
      season2026: season,
      financials2025Tkr: {
        clubRevenue: club.clubRevenue2025Tkr,
        womensRevenue: club.womensRevenue2025Tkr,
        womensResult: club.womensResult2025Tkr,
        clubEquity: club.clubEquityTkr,
      },
      valuationMethod: club.valuationMethod,
      source: club.source,
      asOfDate: '2026-11-29',
      notes: club.notes,
    },
  };
});

export const DAMALLSVENSKAN_CLUBS_BY_ID: Record<string, Club> = Object.fromEntries(
  DAMALLSVENSKAN_CLUBS.map((club) => [club.id, club]),
);
