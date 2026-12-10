// Shared Buy/Sell bottom-sheet (Prompt 10).
// Works for ANY Tradable entity — clubs OR players — using the shared market
// spread and impact model. One component, not a duplicated club flow.

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Wallet } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { Sheet } from '../components/Sheet';
import { Button, Badge, InfoTip } from '../components/ui';
import { ClubLogo } from '../components/ClubLogo';
import type { Tradable, TradeSide } from '../types';
import { computePrice, costForShares, formatPrice } from '../lib/pricing';
import { askPrice, bidPrice, priceImpact } from '../lib/market';
import { MARKET, USE_SUPABASE } from '../config';
import { useAuth } from '../state/AuthContext';
import { UiModeControl } from '../components/UiModeControl';
import type { GlossaryId } from '../data/glossary';

export function TradeSheet({
  open, side, entity, onClose,
}: {
  open: boolean;
  side: TradeSide;
  entity: Tradable | null;
  onClose: () => void;
}) {
  const {
    portfolio, executeTradeByShares, executeSupabaseTrade, marketSpread,
    marketSupplyDepthValue, marketImpactCap, pushToast, navigate, uiMode, setUiMode,
  } = useApp();
  const { user } = useAuth();
  const [tradeSide, setTradeSide] = useState(side);
  const [quantity, setQuantity] = useState('1');
  const [amount, setAmount] = useState('');
  const [sizingMode, setSizingMode] = useState<'shares' | 'amount'>('shares');
  const quantityRef = useRef('1');
  const [quantityMessage, setQuantityMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const repeatTimer = useRef<number | null>(null);
  const speedTimer = useRef<number | null>(null);
  const heldButton = useRef(false);

  useEffect(() => {
    if (open) {
      setTradeSide(side);
      quantityRef.current = '1';
      setQuantity('1');
      setAmount('');
      setSizingMode('shares');
      setQuantityMessage(null);
    }
  }, [open, side, entity?.id]);

  useEffect(() => () => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    if (repeatTimer.current !== null) window.clearInterval(repeatTimer.current);
    if (speedTimer.current !== null) window.clearTimeout(speedTimer.current);
  }, []);

  if (!entity) return null;
  const selectedEntity = entity;
  const needsLogin = USE_SUPABASE && !user;
  const needsEmailVerification = USE_SUPABASE && Boolean(user && !user.email_confirmed_at);
  const isSupabaseClubTrade = USE_SUPABASE && selectedEntity.kind === 'club';
  const mid = computePrice(selectedEntity);
  const price = isSupabaseClubTrade
    ? (marketSpread === null ? 0 : mid * (tradeSide === 'buy' ? 1 + marketSpread / 2 : 1 - marketSpread / 2))
    : tradeSide === 'buy' ? askPrice(selectedEntity) : bidPrice(selectedEntity);
  const holding = portfolio.holdings.find((h) => h.kind === selectedEntity.kind && h.refId === selectedEntity.id);
  const maxSellShares = holding?.shares ?? 0;
  const maxBuyShares = maxAffordableShares(portfolio.cash, price, selectedEntity.sharesAvailable);
  const maximum = tradeSide === 'buy' ? maxBuyShares : maxSellShares;
  const amountValue = /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(amount) ? Number(amount) : 0;
  const amountShares = price > 0 && Number.isFinite(amountValue)
    ? Math.min(maximum, Math.floor(amountValue / price))
    : 0;
  const shares = uiMode === 'advanced' && sizingMode === 'amount'
    ? amountShares
    : /^\d+$/.test(quantity) ? Number(quantity) : 0;
  const cost = costForShares(shares, price);
  const unspent = Math.max(0, amountValue - cost);

  const marketConfigReady = marketSpread !== null && marketSupplyDepthValue !== null && marketImpactCap !== null;
  const valid = Number.isInteger(shares) && (!isSupabaseClubTrade || marketConfigReady) && (tradeSide === 'buy'
    ? shares >= 1 && shares <= maxBuyShares && cost <= portfolio.cash
    : shares >= 1 && shares <= maxSellShares);

  function setClampedQuantity(value: number, message?: string) {
    const upperBound = Math.max(1, maximum);
    const clamped = Math.min(upperBound, Math.max(1, Math.floor(value)));
    updateQuantity(String(clamped), message ?? (clamped !== value ? `Maximum is ${maximum} shares.` : null));
  }

  function updateQuantity(next: string, message: string | null = null) {
    quantityRef.current = next;
    setQuantity(next);
    setQuantityMessage(message);
  }

  function handleAmountChange(value: string) {
    if (!/^\d*\.?\d*$/.test(value)) return;
    setAmount(value);
  }

  function setAmountFraction(fraction: number) {
    const availableValue = tradeSide === 'buy'
      ? portfolio.cash
      : costForShares(maxSellShares, price);
    setAmount((availableValue * fraction).toFixed(2));
  }

  function setSellAll() {
    setSizingMode('shares');
    setClampedQuantity(maxSellShares);
  }

  function stepQuantity(step: number) {
    const current = /^\d+$/.test(quantityRef.current) ? Number(quantityRef.current) : 1;
    setClampedQuantity(current + step);
  }

  function stopRepeating() {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    if (repeatTimer.current !== null) window.clearInterval(repeatTimer.current);
    if (speedTimer.current !== null) window.clearTimeout(speedTimer.current);
    holdTimer.current = null;
    repeatTimer.current = null;
    speedTimer.current = null;
  }

  function startRepeating(step: number) {
    stopRepeating();
    heldButton.current = false;
    holdTimer.current = window.setTimeout(() => {
      heldButton.current = true;
      stepQuantity(step);
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      repeatTimer.current = window.setInterval(() => {
        stepQuantity(step);
      }, 150);
      if (!reducedMotion) {
        speedTimer.current = window.setTimeout(() => {
          if (repeatTimer.current !== null) window.clearInterval(repeatTimer.current);
          repeatTimer.current = window.setInterval(() => stepQuantity(step), 75);
          speedTimer.current = null;
        }, 250);
      }
    }, 350);
  }

  function handleStepClick(step: number) {
    if (heldButton.current) {
      heldButton.current = false;
      return;
    }
    stepQuantity(step);
  }

  function handleQuantityChange(value: string) {
    if (!/^\d*$/.test(value)) {
      setQuantityMessage('Enter a whole number of shares.');
      return;
    }
    if (value === '') {
      updateQuantity('');
      setQuantityMessage(null);
      return;
    }
    const parsed = Number(value);
    if (parsed < 1) {
      setClampedQuantity(1, 'Minimum is 1 share.');
      return;
    }
    if (parsed > maximum) {
      setClampedQuantity(maximum, `Maximum is ${maximum} shares.`);
      return;
    }
    updateQuantity(value);
  }

  function handleQuantityKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      stepQuantity(1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      stepQuantity(-1);
    } else if (event.key === 'PageUp') {
      event.preventDefault();
      stepQuantity(10);
    } else if (event.key === 'PageDown') {
      event.preventDefault();
      stepQuantity(-10);
    } else if (event.key.length === 1 && !/[0-9]/.test(event.key)) {
      event.preventDefault();
      setQuantityMessage('Enter a whole number of shares.');
    }
  }

  async function confirm() {
    if (!valid || submitting) return;
    setSubmitting(true);
    try {
      const res = isSupabaseClubTrade
        ? await executeSupabaseTrade(tradeSide, selectedEntity.id, shares)
        : executeTradeByShares(tradeSide, selectedEntity.kind, selectedEntity.id, shares);
      if (res.ok) {
        pushToast({
          tone: 'success',
          title: `${tradeSide === 'buy' ? 'Bought' : 'Sold'} ${res.shares} ${selectedEntity.shortName} ${res.shares === 1 ? 'share' : 'shares'}`,
          body: `Filled @ $${formatPrice(res.price)} • Total $${res.total.toFixed(2)} • New cash $${res.newCash.toFixed(2)}`,
        });
        onClose();
      } else {
        pushToast({ tone: 'error', title: 'Order rejected', body: res.message });
      }
    } finally {
      setSubmitting(false);
    }
  }

  const label = entity.kind === 'player' ? 'player shares' : 'shares';
  const atMinimum = shares <= 1;
  const atMaximum = maximum === 0 || shares >= maximum;
  const impactEstimate = marketSupplyDepthValue !== null && marketImpactCap !== null
    ? priceImpact(shares, selectedEntity.initialPrice, marketSupplyDepthValue) * 100
    : null;
  const signedImpact = impactEstimate === null ? null : impactEstimate * (tradeSide === 'buy' ? 1 : -1);
  const estimatedMarketPrice = impactEstimate === null
    ? null
    : Math.max(
      selectedEntity.initialPrice * MARKET.MIN_MULTIPLE,
      Math.min(
        selectedEntity.initialPrice * MARKET.MAX_MULTIPLE,
        mid * (1 + (signedImpact ?? 0) / 100),
      ),
    );
  const spreadCost = marketSpread === null ? null : Math.abs(cost - costForShares(shares, mid));
  const cashAfter = portfolio.cash + (tradeSide === 'buy' ? -cost : cost);
  const holdingAfter = (holding?.shares ?? 0) + (tradeSide === 'buy' ? shares : -shares);
  const averageCostAfterBuy = holding
    ? (holding.avgBuyPrice * holding.shares + price * shares) / (holding.shares + shares || 1)
    : price;
  const realisedGainLoss = holding ? (price - holding.avgBuyPrice) * shares : null;

  return (
    <Sheet
      open={open} onClose={onClose}
      title={
        <span className="grid gap-2">
          <span className="flex items-center gap-2">
            {tradeSide === 'buy' ? <ArrowUp size={18} className="text-success-500" /> : <ArrowDown size={18} className="text-error-500" />}
            Trade {entity.shortName}
          </span>
          <UiModeControl value={uiMode} onChange={setUiMode} ariaLabel="Trading mode" />
        </span>
      }
      footer={
        needsLogin
          ? <Button block size="lg" onClick={() => { onClose(); navigate('auth'); }}>Sign in to trade</Button>
          : needsEmailVerification
            ? <Button block size="lg" disabled>Verify email to trade</Button>
          : <Button block size="lg" variant={tradeSide === 'buy' ? 'success' : 'danger'} disabled={!valid || submitting} onClick={() => void confirm()}>
            {submitting ? 'Submitting…' : tradeSide === 'buy' ? `Buy ${shares > 0 ? shares : ''} ${shares === 1 ? 'share' : 'shares'}` : 'Confirm sell'}
          </Button>
      }
    >
      {needsLogin ? (
        <div className="card p-5 text-center">
          <p className="font-display font-bold text-lg">Sign in to trade</p>
          <p className="text-sm text-ink-500 dark:text-ink-400 mt-1">Browse this free-to-play game without an account. Sign in and confirm your email to trade using virtual currency.</p>
        </div>
      ) : needsEmailVerification ? (
        <div className="card p-5 text-center">
          <p className="font-display font-bold text-lg">Verify your email to trade</p>
          <p className="text-sm text-ink-500 dark:text-ink-400 mt-1">Confirm the email address on your account to place trades with virtual currency.</p>
        </div>
      ) : <>
      <div role="radiogroup" aria-label="Order side" className="grid grid-cols-2 gap-2 mb-4">
        {(['buy', 'sell'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={tradeSide === value}
            onClick={() => setTradeSide(value)}
            className={`tap tap-scale min-h-11 rounded-xl font-semibold ${tradeSide === value ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300' : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300'}`}
          >
            {value === 'buy' ? 'Buy' : 'Sell'}
          </button>
        ))}
      </div>
      {/* entity header */}
      <div className="flex items-center gap-3 p-3 rounded-xl bg-ink-50 dark:bg-ink-800/50 mb-4">
        <ClubLogo abbr={entity.abbr} color={entity.brandColor} color2={entity.brandColor2} size={40} />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-sm">{entity.shortName}</p>
            <Badge tone={entity.kind === 'player' ? 'sky' : 'brand'}>{entity.kind}</Badge>
          </div>
          <p className="text-xs text-ink-400">{entity.sharesAvailable} / {entity.totalShares} {label} available</p>
        </div>
        <div className="text-right">
          <p className="font-bold tabular">{formatPrice(price)} FXD</p>
          <p className="text-[11px] text-ink-400">per share</p>
        </div>
      </div>

      {/* balance / holding context */}
      {uiMode === 'advanced' && <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-3 text-xs">
        <Wallet size={14} className="text-ink-400" />
        <span className="text-ink-500 dark:text-ink-400">Cash:</span>
        <span className="font-semibold tabular">${portfolio.cash.toFixed(2)}</span>
        {tradeSide === 'sell' && (
          <>
            <span className="text-ink-300">·</span>
            <span className="text-ink-500 dark:text-ink-400">You own:</span>
            <span className="font-semibold tabular">{holding?.shares ?? 0} {label}</span>
          </>
        )}
      </div>}

      {uiMode === 'advanced' && (
        <div className="mb-3">
          <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-ink-500 dark:text-ink-400">
            Position size <InfoTip id="position_size" />
          </p>
          <div role="radiogroup" aria-label="Position size" className="grid grid-cols-2 gap-2">
            {(['shares', 'amount'] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={sizingMode === value}
                onClick={() => setSizingMode(value)}
                className={`tap tap-scale min-h-11 rounded-xl font-semibold ${sizingMode === value ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300' : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300'}`}
              >
                {value === 'shares' ? 'By shares' : 'By amount (FXD)'}
              </button>
            ))}
          </div>
        </div>
      )}

      {uiMode === 'advanced' && sizingMode === 'amount' ? (
        <>
          <div className="mb-1.5 flex items-center gap-1">
            <label htmlFor="trade-amount" className="text-xs font-semibold text-ink-500 dark:text-ink-400 uppercase tracking-wide">
              Amount (FXD)
            </label>
            <InfoTip id="position_size" />
          </div>
          <input
            id="trade-amount"
            type="text"
            inputMode="decimal"
            role="spinbutton"
            aria-label="Amount (FXD)"
            aria-valuemin={0}
            value={amount}
            onChange={(event) => handleAmountChange(event.target.value)}
            className="w-full h-14 px-3 rounded-2xl bg-ink-100 dark:bg-ink-800 text-center font-display font-extrabold text-2xl tabular focus:outline-none focus:ring-2 focus:ring-primary-400"
          />
          <div className="mt-2 mb-1 flex items-center gap-1 text-xs text-ink-500 dark:text-ink-400">
            Quick amounts <InfoTip id="position_size" />
          </div>
          <div className="flex gap-2">
            {[0.25, 0.5, 0.75].map((fraction) => (
              <button
                key={fraction}
                type="button"
                onClick={() => setAmountFraction(fraction)}
                className="tap tap-scale min-h-11 flex-1 rounded-xl bg-ink-100 px-2 text-sm font-semibold text-ink-600 dark:bg-ink-800 dark:text-ink-300"
              >
                {fraction * 100}%
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAmountFraction(1)}
              className="tap tap-scale min-h-11 flex-1 rounded-xl bg-ink-100 px-2 text-sm font-semibold text-ink-600 dark:bg-ink-800 dark:text-ink-300"
            >
              Max
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-500 dark:text-ink-400">
            You will {tradeSide} {shares} shares for {cost.toFixed(2)} FXD. {unspent.toFixed(2)} FXD stays unspent.
          </p>
        </>
      ) : (
      <>
      {/* quantity stepper */}
      <label htmlFor="trade-share-quantity" className="block text-xs font-semibold text-ink-500 dark:text-ink-400 uppercase tracking-wide mb-1.5">
        Shares
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Decrease shares"
          disabled={atMinimum}
          onPointerDown={() => startRepeating(-1)}
          onPointerUp={stopRepeating}
          onPointerLeave={stopRepeating}
          onPointerCancel={stopRepeating}
          onClick={() => handleStepClick(-1)}
          className="tap tap-scale w-11 h-11 shrink-0 rounded-xl bg-ink-100 dark:bg-ink-800 text-lg font-bold disabled:opacity-40 disabled:cursor-not-allowed"
        >−</button>
        <input
          id="trade-share-quantity"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          role="spinbutton"
          aria-label="Shares"
          aria-valuemin={1}
          aria-valuemax={maximum}
          aria-valuenow={shares || undefined}
          value={quantity}
          onChange={(event) => handleQuantityChange(event.target.value)}
          onBlur={() => {
            if (!quantityRef.current) updateQuantity('1');
          }}
          onKeyDown={handleQuantityKeyDown}
          className="w-full h-14 min-w-0 px-3 rounded-2xl bg-ink-100 dark:bg-ink-800 text-center font-display font-extrabold text-2xl tabular focus:outline-none focus:ring-2 focus:ring-primary-400"
        />
        <button
          type="button"
          aria-label="Increase shares"
          disabled={atMaximum}
          onPointerDown={() => startRepeating(1)}
          onPointerUp={stopRepeating}
          onPointerLeave={stopRepeating}
          onPointerCancel={stopRepeating}
          onClick={() => handleStepClick(1)}
          className="tap tap-scale w-11 h-11 shrink-0 rounded-xl bg-ink-100 dark:bg-ink-800 text-lg font-bold disabled:opacity-40 disabled:cursor-not-allowed"
        >+</button>
      </div>
      {quantityMessage && <p role="status" className="mt-1.5 text-xs text-warning-600">{quantityMessage}</p>}
      </>
      )}
      {uiMode === 'advanced' && tradeSide === 'sell' && (
        <div className="mt-2 flex items-center gap-1">
          <button
            type="button"
            onClick={setSellAll}
            className="tap tap-scale min-h-11 flex-1 rounded-xl bg-ink-100 text-sm font-semibold text-ink-600 dark:bg-ink-800 dark:text-ink-300"
          >
            Sell all
          </button>
          <InfoTip id="position_size" />
        </div>
      )}

      {/* live calculation */}
      {uiMode === 'advanced' && <div className="mt-4 p-3.5 rounded-2xl border border-ink-100 dark:border-ink-800 space-y-2">
        <Row label="Estimate: fill price per share" value={marketSpread === null && isSupabaseClubTrade ? '—' : `${formatPrice(price)} FXD`} infoId="estimated_fill" />
        <Row label="Estimate: total" value={marketSpread === null && isSupabaseClubTrade ? '—' : `${cost.toFixed(2)} FXD`} strong infoId="order_preview" />
        <Row label="Estimate: spread cost" value={spreadCost === null ? '—' : `${spreadCost.toFixed(2)} FXD`} infoId="spread_cost" />
        <Row label="Estimate: price impact" value={signedImpact === null ? '—' : `${signedImpact >= 0 ? '+' : ''}${signedImpact.toFixed(2)}%`} infoId="price_impact" />
        <Row label="Estimate: market price after trade" value={estimatedMarketPrice === null ? '—' : `${formatPrice(estimatedMarketPrice)} FXD`} infoId="price_impact" />
        <Row label="Estimate: cash after" value={`${cashAfter.toFixed(2)} FXD`} infoId="order_preview" />
        <Row label="Estimate: holding after" value={`${holdingAfter} shares`} infoId="order_preview" />
        {tradeSide === 'buy'
          ? <Row label="Estimate: new average cost" value={`${formatPrice(averageCostAfterBuy)} FXD`} infoId="cost_basis" />
          : <Row label="Estimate: realised gain/loss" value={realisedGainLoss === null ? 'n/a' : `${realisedGainLoss >= 0 ? '+' : ''}${realisedGainLoss.toFixed(2)} FXD`} infoId="realized_pl" />
        }
        {impactEstimate !== null && impactEstimate >= 3 && (
          <div className="flex items-center gap-1">
            <p role="status" className="text-xs font-semibold text-warning-700 dark:text-warning-400">
              This order would move the price by 3% or more.
            </p>
            <InfoTip id="price_impact" />
          </div>
        )}
        {isSupabaseClubTrade && !marketConfigReady && (
          <p role="alert" className="text-xs text-error-600 font-semibold">Market pricing configuration unavailable; orders are disabled.</p>
        )}
        {tradeSide === 'buy' && shares > entity.sharesAvailable && (
          <p className="text-xs text-error-600 font-semibold">Only {entity.sharesAvailable} {label} available on the market.</p>
        )}
        {tradeSide === 'buy' && cost > portfolio.cash && (
          <p className="text-xs text-error-600 font-semibold">Not enough cash. Balance: ${portfolio.cash.toFixed(2)}.</p>
        )}
        {tradeSide === 'sell' && shares > maxSellShares && (
          <p className="text-xs text-error-600 font-semibold">You only own {maxSellShares} {label}.</p>
        )}
      </div>}

      {uiMode === 'simple' ? (
        <div className="mt-4 space-y-2">
          <Row label="Estimated total" value={`${cost.toFixed(2)} FXD`} strong />
          <p className="text-xs text-ink-500 dark:text-ink-400 text-center">Instant trade at the quoted price. No buyer needed.</p>
        </div>
      ) : tradeSide === 'buy' && holding && (
        <p className="mt-3 text-xs text-ink-400 text-center">
          You already own <Badge tone="brand">{holding.shares} {label}</Badge> @ avg ${formatPrice(holding.avgBuyPrice)}.
        </p>
      )}
      </>}
    </Sheet>
  );
}

function Row({ label, value, strong, infoId }: { label: string; value: string; strong?: boolean; infoId?: GlossaryId }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-1 text-ink-500 dark:text-ink-400">{label}{infoId && <InfoTip id={infoId} />}</span>
      <span className={`tabular ${strong ? 'font-display font-extrabold text-base' : 'font-semibold'}`}>{value}</span>
    </div>
  );
}

function maxAffordableShares(cash: number, price: number, available: number): number {
  if (!Number.isFinite(cash) || !Number.isFinite(price) || price <= 0 || available < 1) return 0;
  let shares = Math.min(Math.floor(cash / price), Math.floor(available));
  while (shares > 0 && costForShares(shares, price) > cash) shares -= 1;
  return shares;
}
