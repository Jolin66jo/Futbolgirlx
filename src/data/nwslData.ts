import rawData from './nwsl_public_data.json';
import type { Club, Player, PricePoint } from '../types';

interface RawSeason {
  s: number;
  played: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  pts: number;
  rank: number;
  po: string;
}

interface RawClub {
  id: string;
  city: string;
  stadium: string;
  cap: number | null;
  founded: number | null;
  att: number | null;
  shirt: string;
  price: number;
  floatShares: number;
  published: number | null;
  seasons: RawSeason[];
}

const data = rawData as { clubs: RawClub[] };
const SHARE_COUNT = 10_000_000;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function makeHistory(basePrice: number, seed: number): PricePoint[] {
  const out: PricePoint[] = [];
  let price = basePrice;
  const now = Date.now();
  for (let i = 29; i >= 0; i--) {
    const wave = Math.sin(seed * 0.7 + (30 - i) * 0.55);
    price = basePrice * (1 + wave * 0.025);
    out.push({ t: now - i * 24 * 60 * 60 * 1000, p: round2(price) });
  }
  out[out.length - 1].p = round2(basePrice);
  return out;
}

const DISPLAY_NAMES: Record<string, string> = {
  LA: 'Los Angeles',
  BAY: 'Bay Area',
  BOS: 'Greater Boston',
  CHI: 'Chicago',
  DEN: 'Denver',
  NYNJ: 'New York / New Jersey',
  HOU: 'Houston',
  KC: 'Kansas City',
  NC: 'North Carolina',
  ORL: 'Orlando',
  POR: 'Portland',
  LOU: 'Louisville',
  SD: 'San Diego',
  SEA: 'Seattle',
  UTA: 'Utah',
  WAS: 'Washington',
};

const CITY_POPULATIONS: Record<string, { city: number; stadium: number }> = {
  NYNJ: { city: 8584629, stadium: 22105 },
  LA: { city: 3869089, stadium: 3869089 },
  CHI: { city: 2731585, stadium: 76380 },
  HOU: { city: 2397315, stadium: 2397315 },
  SD: { city: 1406106, stadium: 1406106 },
  BAY: { city: 989814, stadium: 989814 },
  SEA: { city: 784777, stadium: 784777 },
  DEN: { city: 740613, stadium: 108658 },
  WAS: { city: 693645, stadium: 693645 },
  BOS: { city: 672973, stadium: 18934 },
  LOU: { city: 641962, stadium: 641962 },
  POR: { city: 635109, stadium: 635109 },
  KC: { city: 521220, stadium: 521220 },
  NC: { city: 506306, stadium: 183582 },
  ORL: { city: 333888, stadium: 333888 },
  UTA: { city: 218428, stadium: 92386 },
};

export const NWSL_CLUBS: Club[] = data.clubs.map((raw, index) => {
  if (raw.floatShares !== SHARE_COUNT) {
    throw new Error(`NWSL source must define ${SHARE_COUNT} shares for ${raw.id}`);
  }

  const latest = raw.seasons[raw.seasons.length - 1];
  const populations = CITY_POPULATIONS[raw.id];
  const performanceScore = latest
    ? Math.max(0, Math.min(1, latest.pts / 65))
    : 0.5;
  return {
    kind: 'club',
    id: raw.id,
    name: raw.id,
    displayName: DISPLAY_NAMES[raw.id] || raw.id,
    shortName: raw.id,
    abbr: raw.id,
    leagueId: 'nwsl',
    city: raw.city || 'n/a',
    cityPopulation: populations?.city,
    stadiumCityPopulation: populations?.stadium,
    stadium: raw.stadium || 'n/a',
    stadiumCapacity: raw.cap,
    stadiumAddress: raw.city || 'n/a',
    sponsor: raw.shirt || 'n/a',
    foundedYear: raw.founded,
    avgAttendance: raw.att,
    statusNote: null,
    brandColor: '#ec4899',
    brandColor2: '#7c3aed',
    basePrice: raw.price,
    initialPrice: raw.price,
    anchorPrice: round2(raw.price * (1 + 0.06 * (8.5 - (latest?.rank ?? 8.5)) / 7.5)),
    currentPrice: raw.price,
    totalShares: SHARE_COUNT,
    sharesAvailable: SHARE_COUNT,
    performanceScore,
    priceHistory: makeHistory(raw.price, index + 1),
    buzz: 50,
    played: latest?.played ?? 0,
    wins: latest?.w ?? 0,
    draws: latest?.d ?? 0,
    losses: latest?.l ?? 0,
    goalsFor: latest?.gf ?? 0,
    goalsAgainst: latest?.ga ?? 0,
    points: latest?.pts ?? 0,
    fixtures: [],
    keyPlayers: [],
    valuationUsd: raw.price * SHARE_COUNT,
    valuationSource: raw.published === null ? 'Futfex valuation' : 'Forbes 2026',
    finalRank: latest?.rank ?? null,
  };
});

export const NWSL_CLUBS_BY_ID: Record<string, Club> = Object.fromEntries(
  NWSL_CLUBS.map((club) => [club.id, club]),
);

export const NWSL_PLAYERS: Player[] = [];
export const NWSL_PLAYERS_BY_ID: Record<string, Player> = {};
