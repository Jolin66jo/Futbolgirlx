import { useCallback, useEffect, useState } from 'react';
import { BellRing, RefreshCw } from 'lucide-react';
import { cancelPriceOrder, fetchMyPriceOrders } from '../data/supabase';
import type { Club, PriceOrderRecord } from '../types';
import { Badge, Button, InfoTip } from './ui';
import { PriceOrderForm } from './PriceOrderForm';

const orderLabels = {
  limit_buy: 'Limit buy',
  limit_sell: 'Limit sell',
  stop_loss: 'Stop-loss sell',
} as const;

export function PriceOrderManager({ clubs }: { clubs: Club[] }) {
  const [orders, setOrders] = useState<PriceOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setOrders(await fetchMyPriceOrders());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load your price orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function cancel(orderId: number) {
    setCancellingId(orderId);
    setError(null);
    try {
      await cancelPriceOrder(orderId);
      await refresh();
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : 'Unable to cancel this price order.');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section className="mt-5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="font-display font-bold text-sm flex items-center gap-2">
          <BellRing size={15} /> Price orders <InfoTip id="price_orders" />
        </h2>
        <Button size="sm" variant="outline" leftIcon={<RefreshCw size={13} />} disabled={loading} onClick={() => void refresh()}>
          Refresh
        </Button>
      </div>
      <div className="card p-4">
        <PriceOrderForm clubs={clubs} onCreated={() => void refresh()} />
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-error-600">{error}</p>}
      {loading ? (
        <p role="status" className="card mt-3 p-4 text-center text-sm text-ink-400">Loading price orders…</p>
      ) : orders.length === 0 ? (
        <p className="card mt-3 p-4 text-center text-sm text-ink-400">No price orders yet.</p>
      ) : (
        <div className="card mt-3 divide-y divide-ink-100 dark:divide-ink-800">
          {orders.map((order) => (
            <article key={order.id} className="px-3 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-sm">{orderLabels[order.order_type]} · {order.club_id}</p>
                  <p className="text-xs text-ink-400">
                    {order.quantity} shares · target {order.trigger_price.toFixed(4)} FXD
                    {order.filled_price !== null && ` · filled at ${order.filled_price.toFixed(4)} FXD`}
                  </p>
                  {order.failure_reason && <p className="mt-1 text-xs text-error-600">{order.failure_reason}</p>}
                  <p className="mt-1 text-[11px] text-ink-400">{new Date(order.created_at).toLocaleString()}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <Badge tone={order.status === 'filled' ? 'success' : order.status === 'failed' ? 'error' : order.status === 'open' ? 'brand' : 'neutral'}>
                    {order.status}
                  </Badge>
                  {order.status === 'open' && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={cancellingId === order.id}
                      onClick={() => void cancel(order.id)}
                      aria-label={`Cancel order ${order.id}`}
                    >
                      {cancellingId === order.id ? 'Cancelling…' : 'Cancel'}
                    </Button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
