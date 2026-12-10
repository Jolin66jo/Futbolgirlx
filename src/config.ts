// App configuration & feature flags.
// API keys are intentionally empty stubs — fill in at the end.

export const APP_NAME = 'futfex';

/** Switch the entire data layer between mock JSON and a live API-Football provider. */
export const USE_MOCK_DATA = true;

/** Use Supabase for authentication, market data, trading, and portfolio state. */
export const USE_SUPABASE = true;

/** When set, persists portfolio + onboarding state to localStorage. */
export const PERSIST_STATE = true;
export const HIDE_OFFICIAL_CLUB_NAMES = true;

/** API-Football (live provider) — stub for now. */
export const API_FOOTBALL_KEY = '';
export const API_FOOTBALL_HOST = 'v3.football.api-sports.io';
export const API_FOOTBALL_BASE = `https://${API_FOOTBALL_HOST}`;

/** DeepSeek API — stub for now. Powers club "buzz" commentary and narratives. */
export const DEEPSEEK_API_KEY = '';
export const DEEPSEEK_API_BASE = 'https://api.deepseek.com';
export const DEEPSEEK_MODEL = 'deepseek-chat';

/** Local-only trading defaults. */
export const TRADING = {
  STARTING_CASH: 10000,
  TOTAL_SHARES_PER_CLUB: 1000,
  TRADING_FEE_BPS: 0, // fee in basis points (0 = no fee for the demo)
} as const;

export const MARKET = {
  SPREAD: 0.002,
  SUPPLY_DEPTH_VALUE: 100_000,
  IMPACT_CAP: 0.05,
  NOISE_TICK_MS: 60_000,
  NOISE_RATE: 0.004,
  ANCHOR_PULL_RATE: 0.01,
  MIN_MULTIPLE: 0.5,
  MAX_MULTIPLE: 2,
} as const;
