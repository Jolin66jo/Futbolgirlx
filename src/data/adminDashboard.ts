import { getSupabaseClient } from '../lib/supabase';
import { mapSupabaseError } from './supabase';

export type AdminDashboardPeriod = '24h' | '7d' | '30d';

export interface AdminDashboardData {
  period: AdminDashboardPeriod;
  generatedAt: string;
  marketMovement: Array<{ bucketAt: string; averageChangePct: number }>;
  trades: {
    total: number;
    buys: number;
    sells: number;
    buyVolumeFxd: number;
    sellVolumeFxd: number;
    sharesTraded: number;
  };
  topClubs: Array<{ ticker: string; tradeCount: number; volumeFxd: number }>;
  priceOrders: Array<{ status: string; count: number }>;
  featureInterest: Array<{ featureKey: string; clickCount: number; updatedAt: string }>;
  accounts: { total: number; emailVerified: number };
}

function objectValue(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`The server returned invalid ${label} data.`);
  }
  return value as Record<string, unknown>;
}

function arrayValue(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`The server returned invalid ${label} data.`);
  return value;
}

function numberValue(value: unknown, label: string): number {
  if (
    typeof value !== 'number'
    && (typeof value !== 'string' || value.trim() === '')
  ) {
    throw new Error(`The server returned an invalid ${label}.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`The server returned an invalid ${label}.`);
  return parsed;
}

function stringValue(value: unknown, label: string): string {
  if (typeof value !== 'string') throw new Error(`The server returned an invalid ${label}.`);
  return value;
}

export async function fetchAdminDashboard(period: AdminDashboardPeriod): Promise<AdminDashboardData> {
  let data: unknown;
  try {
    const result = await getSupabaseClient().rpc('admin_dashboard', { p_period: period });
    const { error } = result;
    if (error) throw error;
    data = result.data;
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to load the admin dashboard.'));
  }

  const result = objectValue(data, 'dashboard');
  const responsePeriod = stringValue(result.period, 'period');
  if (responsePeriod !== '24h' && responsePeriod !== '7d' && responsePeriod !== '30d') {
    throw new Error('The server returned an unsupported dashboard period.');
  }
  const tradeData = objectValue(result.trades, 'trade summary');
  const accountData = objectValue(result.accounts, 'account summary');
  return {
    period: responsePeriod,
    generatedAt: stringValue(result.generated_at, 'generation time'),
    marketMovement: arrayValue(result.market_movement, 'market movement').map((item) => {
      const row = objectValue(item, 'market movement point');
      return {
        bucketAt: stringValue(row.bucket_at, 'market movement time'),
        averageChangePct: numberValue(row.average_change_pct, 'market movement value'),
      };
    }),
    trades: {
      total: numberValue(tradeData.total, 'trade count'),
      buys: numberValue(tradeData.buys, 'buy count'),
      sells: numberValue(tradeData.sells, 'sell count'),
      buyVolumeFxd: numberValue(tradeData.buy_volume_fxd, 'buy volume'),
      sellVolumeFxd: numberValue(tradeData.sell_volume_fxd, 'sell volume'),
      sharesTraded: numberValue(tradeData.shares_traded, 'shares traded'),
    },
    topClubs: arrayValue(result.top_clubs, 'top clubs').map((item) => {
      const row = objectValue(item, 'club activity');
      return {
        ticker: stringValue(row.ticker, 'club ticker'),
        tradeCount: numberValue(row.trade_count, 'club trade count'),
        volumeFxd: numberValue(row.volume_fxd, 'club trading volume'),
      };
    }),
    priceOrders: arrayValue(result.price_orders, 'price orders').map((item) => {
      const row = objectValue(item, 'price order status');
      return {
        status: stringValue(row.status, 'price order status'),
        count: numberValue(row.count, 'price order count'),
      };
    }),
    featureInterest: arrayValue(result.feature_interest, 'feature interest').map((item) => {
      const row = objectValue(item, 'feature interest');
      return {
        featureKey: stringValue(row.feature_key, 'feature key'),
        clickCount: numberValue(row.click_count, 'feature interest count'),
        updatedAt: stringValue(row.updated_at, 'feature interest update time'),
      };
    }),
    accounts: {
      total: numberValue(accountData.total, 'account count'),
      emailVerified: numberValue(accountData.email_verified, 'verified account count'),
    },
  };
}
