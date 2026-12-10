// "How is this valued?" modal — explains the four factors (Section 4).

import { Activity, Flame, MapPin, TrendingUp } from 'lucide-react';
import { Sheet } from '../components/Sheet';

export function ValuationModal({
  open,
  onClose,
  source = 'Futfex valuation',
}: {
  open: boolean;
  onClose: () => void;
  source?: string;
}) {
  const factors = [
    { icon: Activity, color: '#10b981', title: 'Starting valuation', body: 'An estimate of what a club is worth, used to set its starting price. Published figures are labelled Forbes 2026; other estimates use Futfex valuation.' },
    { icon: Flame, color: '#ec4899', title: 'League position', body: "The club's final regular-season position sets its base price level. Playoffs do not count." },
    { icon: MapPin, color: '#0ea5e9', title: 'Player demand', body: 'The more shares players hold in a club, the higher its price tends to be. Selling shares lowers the held total, and the price settles accordingly.' },
    { icon: TrendingUp, color: '#f43f5e', title: 'Trading activity', body: 'Each trade moves the price straight away. Bigger orders move it more, up to 5% per trade; small random moves happen each minute.' },
  ];

  return (
    <Sheet open={open} onClose={onClose} title="How is this valued?" size="lg">
      <p className="text-sm text-ink-500 dark:text-ink-400 leading-relaxed">
        A club's price reflects its starting valuation, final regular-season position, the number of shares players hold, and market activity.
      </p>
      <p className="mt-2 text-sm text-ink-500 dark:text-ink-400 leading-relaxed">
        This club's starting valuation is labelled <span className="font-semibold text-ink-700 dark:text-ink-200">{source}</span>. Published figures are labelled Forbes 2026; other estimates use Futfex valuation.
      </p>

      {/* four-part diagram */}
      <div className="my-5 grid grid-cols-4 gap-2">
        {factors.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="flex flex-col items-center gap-1.5 text-center">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-card" style={{ background: f.color }}>
                <Icon size={20} />
              </div>
              <span className="text-[10px] font-semibold leading-tight">{f.title.split(' ')[0]}</span>
            </div>
          );
        })}
      </div>

      <div className="space-y-3 mt-2">
        {factors.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="flex gap-3 p-3 rounded-xl bg-ink-50 dark:bg-ink-800/50">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0" style={{ background: f.color }}>
                <Icon size={18} />
              </div>
              <div>
                <p className="font-semibold text-sm">{f.title}</p>
                <p className="text-xs text-ink-500 dark:text-ink-400 leading-relaxed mt-0.5">{f.body}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 p-3.5 rounded-xl bg-grad-brand-soft border border-primary-200/60 dark:border-primary-800/40">
        <p className="text-xs text-ink-600 dark:text-ink-300 leading-relaxed">
          This is a game with virtual shares and virtual cash. Prices can move up or down; no outcome is guaranteed.
        </p>
      </div>
    </Sheet>
  );
}
