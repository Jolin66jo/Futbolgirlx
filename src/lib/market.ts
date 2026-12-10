import { MARKET } from '../config';
import type { Tradable, TradeSide } from '../types';

export type MarketEntity = Pick<Tradable,
  'basePrice' | 'initialPrice' | 'anchorPrice' | 'currentPrice' | 'sharesHeld' | 'baseAnchorPrice'
>;

export function roundPrice(n: number): number {
  return Math.round(n * 1_000_000) / 1_000_000;
}

export function midPrice(entity: MarketEntity): number {
  return entity.currentPrice ?? entity.initialPrice ?? entity.basePrice;
}

export function bidPrice(entity: MarketEntity): number {
  return roundPrice(midPrice(entity) * (1 - MARKET.SPREAD / 2));
}

export function askPrice(entity: MarketEntity): number {
  return roundPrice(midPrice(entity) * (1 + MARKET.SPREAD / 2));
}

export function clubDepth(initialPrice: number, supplyDepthValue: number = MARKET.SUPPLY_DEPTH_VALUE): number {
  return Math.max(1, supplyDepthValue / initialPrice);
}

export function priceImpact(
  quantity: number,
  initialPrice: number,
  supplyDepthValue: number = MARKET.SUPPLY_DEPTH_VALUE,
): number {
  return Math.min(Math.abs(quantity) / clubDepth(initialPrice, supplyDepthValue), MARKET.IMPACT_CAP);
}

export function boundPrice(price: number, initialPrice: number): number {
  return roundPrice(Math.max(initialPrice * MARKET.MIN_MULTIPLE, Math.min(initialPrice * MARKET.MAX_MULTIPLE, price)));
}

export function applyTradeImpact(
  entity: MarketEntity,
  quantity: number,
  side: TradeSide,
  supplyDepthValue: number = MARKET.SUPPLY_DEPTH_VALUE,
): { price: number; anchor: number } {
  const initial = entity.initialPrice ?? entity.basePrice;
  const direction = side === 'buy' ? 1 : -1;
  const impact = priceImpact(quantity, initial, supplyDepthValue);
  const current = midPrice(entity);
  const baseAnchor = entity.baseAnchorPrice ?? entity.anchorPrice ?? initial;
  const sharesHeld = Math.max(0, (entity.sharesHeld ?? 0) + direction * Math.abs(quantity));
  const nextPrice = boundPrice(current * (1 + direction * impact), initial);
  const nextAnchor = boundPrice(baseAnchor * (1 + sharesHeld / clubDepth(initial, supplyDepthValue)), initial);
  return { price: nextPrice, anchor: nextAnchor };
}

export function tickMarket(entity: MarketEntity, random: () => number = Math.random): { price: number; anchor: number } {
  const initial = entity.initialPrice ?? entity.basePrice;
  const current = midPrice(entity);
  const anchor = entity.anchorPrice ?? initial;
  const noise = (random() * 2 - 1) * MARKET.NOISE_RATE;
  const pull = MARKET.ANCHOR_PULL_RATE * ((anchor - current) / Math.max(current, 0.0001));
  const nextPrice = boundPrice(current * (1 + noise + pull), initial);
  return { price: nextPrice, anchor: boundPrice(anchor, initial) };
}
