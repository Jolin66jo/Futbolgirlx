export const COMING_SOON_FEATURES = [
  { key: 'whale_tracker', name: 'Whale Tracker' },
  { key: 'futfex_pro_subscription', name: 'Futfex Pro Subscription' },
  { key: 'private_leagues', name: 'Private Leagues' },
  { key: 'halftime_boosters', name: 'Halftime Boosters' },
] as const;

export type FeatureInterestKey = typeof COMING_SOON_FEATURES[number]['key'];
