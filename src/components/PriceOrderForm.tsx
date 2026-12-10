import { useState, type FormEvent } from 'react';
import type { Club, PriceOrderType } from '../types';
import { createPriceOrder } from '../data/supabase';
import { Button, InfoTip } from './ui';

export function PriceOrderForm({
  clubs,
  initialClubId,
  onCreated,
}: {
  clubs: Club[];
  initialClubId?: string;
  onCreated?: () => void;
}) {
  const [search, setSearch] = useState('');
  const [clubId, setClubId] = useState(initialClubId ?? '');
  const [orderType, setOrderType] = useState<PriceOrderType>('limit_buy');
  const [quantity, setQuantity] = useState('1');
  const [triggerPrice, setTriggerPrice] = useState(() => {
    const club = clubs.find((entry) => entry.id === initialClubId);
    return club ? (club.currentPrice ?? club.basePrice).toFixed(6) : '';
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const selectedClub = clubs.find((club) => club.id === clubId);
  const filteredClubs = clubs.filter((club) => (
    `${club.abbr} ${club.displayName} ${club.city}`.toLowerCase().includes(search.trim().toLowerCase())
  ));

  function chooseClub(nextClubId: string) {
    setClubId(nextClubId);
    const club = clubs.find((entry) => entry.id === nextClubId);
    setTriggerPrice(club ? (club.currentPrice ?? club.basePrice).toFixed(6) : '');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setConfirmation(null);
    if (!selectedClub) {
      setError('Choose a club before placing an order.');
      return;
    }

    const parsedQuantity = Number(quantity);
    const parsedTriggerPrice = Number(triggerPrice);
    if (!Number.isSafeInteger(parsedQuantity) || parsedQuantity < 1) {
      setError('Enter a whole-share quantity greater than zero.');
      return;
    }
    if (!Number.isFinite(parsedTriggerPrice) || parsedTriggerPrice <= 0) {
      setError('Enter a target price greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const orderId = await createPriceOrder({
        clubId,
        orderType,
        quantity: parsedQuantity,
        triggerPrice: parsedTriggerPrice,
      });
      setConfirmation(`Price order #${orderId} is open.`);
      onCreated?.();
    } catch (orderError) {
      setError(orderError instanceof Error ? orderError.message : 'Unable to place this price order.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-3">
      <div className="flex items-center gap-1">
        <h3 className="font-display font-bold text-sm">Price-trigger order</h3>
        <InfoTip id="price_orders" />
      </div>

      {!initialClubId && (
        <div className="space-y-2">
          <label className="block text-xs font-semibold" htmlFor="price-order-search">Search clubs</label>
          <input
            id="price-order-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by ticker or city"
            className="w-full h-10 px-3 rounded-lg bg-ink-100 dark:bg-ink-800 text-sm"
          />
          <label className="sr-only" htmlFor="price-order-club">Choose club</label>
          <select
            id="price-order-club"
            value={clubId}
            onChange={(event) => chooseClub(event.target.value)}
            required
            className="w-full h-10 px-3 rounded-lg bg-ink-100 dark:bg-ink-800 text-sm"
          >
            <option value="">Select a club</option>
            {filteredClubs.map((club) => (
              <option key={club.id} value={club.id}>{club.abbr} — {club.city}</option>
            ))}
          </select>
        </div>
      )}

      {initialClubId && selectedClub && (
        <p className="text-sm font-semibold">{selectedClub.abbr} <span className="text-ink-400 font-normal">— {selectedClub.city}</span></p>
      )}

      <div>
        <label className="block text-xs font-semibold mb-1" htmlFor="price-order-type">Order type</label>
        <select
          id="price-order-type"
          value={orderType}
          onChange={(event) => {
            const value = event.target.value;
            if (value === 'limit_buy' || value === 'limit_sell' || value === 'stop_loss') setOrderType(value);
          }}
          className="w-full h-10 px-3 rounded-lg bg-ink-100 dark:bg-ink-800 text-sm"
        >
          <option value="limit_buy">Limit buy (ask at or below target)</option>
          <option value="limit_sell">Limit sell (bid at or above target)</option>
          <option value="stop_loss">Stop-loss sell (market price at or below target)</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold mb-1" htmlFor="price-order-quantity">Shares</label>
          <input
            id="price-order-quantity"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            required
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-ink-100 dark:bg-ink-800 text-sm tabular"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1" htmlFor="price-order-trigger">Target price (FXD/share)</label>
          <input
            id="price-order-trigger"
            type="number"
            inputMode="decimal"
            min="0.000001"
            step="0.000001"
            required
            value={triggerPrice}
            onChange={(event) => setTriggerPrice(event.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-ink-100 dark:bg-ink-800 text-sm tabular"
          />
        </div>
      </div>

      <p className="text-xs leading-relaxed text-ink-400">
        Orders are checked on market ticks. Limit orders respect your target after the spread; stop-loss sells may fill below the stop. Open orders reserve the needed FXD or shares until filled or cancelled.
      </p>
      {error && <p role="alert" className="text-xs text-error-600">{error}</p>}
      {confirmation && <p role="status" className="text-xs text-success-600">{confirmation}</p>}
      <Button type="submit" block disabled={submitting || !selectedClub}>
        {submitting ? 'Placing order…' : 'Place order'}
      </Button>
    </form>
  );
}
