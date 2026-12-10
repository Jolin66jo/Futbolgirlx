import type { Tradable } from '../types';
import { midPrice } from './market';

export function computePrice(e: Pick<Tradable, 'basePrice' | 'initialPrice' | 'anchorPrice' | 'currentPrice'>): number {
  return midPrice(e);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatPrice(price: number): string {
  return Math.abs(price) > 0 && Math.abs(price) < 1 ? price.toPrecision(3) : price.toFixed(2);
}

export function sharesForAmount(amount: number, price: number): number {
  if (price <= 0) return 0;
  return Math.floor(amount / price);
}

export function costForShares(shares: number, price: number): number {
  return round2(shares * price);
}

export function pctChange(latest: number, prev: number): number {
  if (prev === 0) return 0;
  return ((latest - prev) / prev) * 100;
}

export function change24h(history: { p: number }[]): number {
  if (history.length < 2) return 0;
  return pctChange(history[history.length - 1].p, history[history.length - 2].p);
}
