// How to Use (Section 6 of the spec).

import { useState } from 'react';
import {
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  BarChart3,
  ClipboardCheck,
  Gift,
  Layers,
  Search,
  Settings,
  SlidersHorizontal,
  Tag,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
  BellRing,
  ShoppingBag,
  Info,
  type LucideIcon,
} from 'lucide-react';
import { ContentPage, Section, P, UL, LI } from './ContentPage';
import { GLOSSARY } from '../data/glossary';
import type { GlossaryId, GlossaryLevel } from '../data/glossary';

const glossaryIcons: Record<GlossaryId, LucideIcon> = {
  valuation: BarChart3,
  demand: Users,
  float: Layers,
  price_impact: ArrowLeftRight,
  league_position: Trophy,
  order_preview: ClipboardCheck,
  estimated_fill: Tag,
  spread_cost: ArrowLeftRight,
  position_size: SlidersHorizontal,
  cost_basis: Wallet,
  realized_pl: TrendingUp,
  bailout_packs: Gift,
  paid_feature: ShoppingBag,
  price_orders: BellRing,
  advanced_mode: Settings,
};

export function HowToUseScreen() {
  const [glossaryLevel, setGlossaryLevel] = useState<GlossaryLevel>('basic');
  const glossaryEntries = (Object.entries(GLOSSARY) as [GlossaryId, (typeof GLOSSARY)[GlossaryId]][])
    .filter(([, entry]) => entry.level === glossaryLevel);

  return (
    <ContentPage title="How to Use" subtitle="From signup to your first trade">
      <Section>
        <P>
          Here's the 60-second version of how Futfex works, from the moment you open the app to your first trade.
        </P>
        <P>
          Trading uses virtual shares and virtual currency. Optional game features may have GBP prices; purchases cannot be withdrawn or exchanged for cash.
        </P>
      </Section>

      <Section title="1. Pick a league">
        <P>
          Choose a league to browse and trade its clubs. The NWSL, WSL, and Damallsvenskan markets are available now.
        </P>
      </Section>

      <Section title="2. Browse clubs">
        <P>
          The League Home shows a standings table and a scrollable list of club cards. Each card shows the club's current share price and 24h change. Use the Standings / Market tabs to switch views, and the search bar to find a specific club.
        </P>
        <UL>
          <LI><Search size={14} className="inline mr-1.5 text-ink-400" />Tap any club to open its detail page.</LI>
        </UL>
      </Section>

      <Section title="3. Read a club's page">
        <P>
          The Club Detail page is where you decide whether to buy. You'll see:
        </P>
        <UL>
          <LI>A 30-day price history chart.</LI>
          <LI>A "shares available" bar showing how many shares from the club's total float remain available.</LI>
          <LI>The FXD value of shares held by players and how it relates to supply depth.</LI>
          <LI>Upcoming fixtures and club information.</LI>
          <LI>A fan buzz index.</LI>
          <LI>The valuation label: "Forbes 2026" for published figures or "Futfex valuation" for other estimates.</LI>
          <LI><Info size={14} className="inline mr-1.5 text-primary-500" />The "How is this valued?" button explains exactly how the price is calculated.</LI>
        </UL>
      </Section>

      <Section title="4. Buy shares">
        <P>
          Tap <span className="inline-flex items-center gap-1 font-semibold text-success-600"><ArrowUpCircle size={14} /> Buy</span> at the bottom and enter a share count. Advanced mode also lets you size a trade by FXD amount and review estimates before confirming. Your cash balance drops and the shares land in your portfolio.
        </P>
      </Section>

      <Section title="5. Sell shares">
        <P>
          Tap <span className="inline-flex items-center gap-1 font-semibold text-error-600"><ArrowDownCircle size={14} /> Sell</span> to offload shares you own. You'll see your current holding and can sell some or all of it. Selling returns shares to the market and adds cash back to your balance.
        </P>
      </Section>

      <Section title="6. Set a price order">
        <P>
          On a club page, use Order to create a limit buy, limit sell, or stop-loss sell. You can also search for a club and manage open orders from your profile. Open orders reserve the required virtual currency or shares until they fill or are cancelled.
        </P>
        <P>
          Orders are checked on market ticks. Limit buys respect the ask target and limit sells respect the bid target after the spread. Stop-loss sells activate at or below the stop and may fill below it. An order may fail if its required balance or shares are unavailable.
        </P>
      </Section>

      <Section title="7. Feature Store">
        <P>
          The Store lists optional GBP-priced FXD packs and game features. Checkout is not active yet; no purchases can be made from the current app version.
        </P>
      </Section>

      <Section title="8. Why prices move">
        <P>
          The valuation glossary explains the starting price estimate and its source. Final league position sets the base price level; the FXD value of shares players hold raises or lowers it; trades move it straight away; small random moves happen each minute. Supply depth is measured in FXD, so equal value moves every club by the same percentage.
        </P>
        <UL>
          <LI><TrendingUp size={14} className="inline mr-1.5 text-primary-500" />Bigger orders move the price more, up to 5% per trade.</LI>
          <LI>Prices can move up or down; there is no guaranteed outcome.</LI>
        </UL>
      </Section>

      <Section title="Glossary">
        <div role="radiogroup" aria-label="Glossary level" className="mb-3 grid grid-cols-2 gap-2">
          {(['basic', 'advanced'] as const).map((level) => (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={glossaryLevel === level}
              onClick={() => setGlossaryLevel(level)}
              className={`tap tap-scale min-h-11 rounded-xl text-sm font-semibold ${glossaryLevel === level ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300' : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300'}`}
            >
              {level === 'basic' ? 'Basic' : 'Advanced'}
            </button>
          ))}
        </div>
        <dl className="space-y-3">
          {glossaryEntries.map(([term, entry]) => {
            const Icon = glossaryIcons[term];
            return (
              <div key={term} className="card p-3 flex items-start gap-3">
                <span className="w-9 h-9 shrink-0 rounded-xl bg-primary-100 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <div>
                  <dt className="font-semibold">{term.replace(/_/g, ' ')}</dt>
                  <dd className="text-sm text-ink-500 dark:text-ink-400">{entry.text}</dd>
                </div>
              </div>
            );
          })}
        </dl>
      </Section>

      <Section title="7. Track your portfolio">
        <P>
          <Wallet size={14} className="inline mr-1.5 text-secondary-500" />The Portfolio tab shows your cash balance and holdings across leagues, including their current value and gain or loss since you bought. The total at the top is cash + holdings combined.
        </P>
      </Section>

      <Section title="Tips">
        <UL>
          <LI>Review the share price and FXD value of player-held shares to understand current market demand.</LI>
          <LI>Prices can move up or down as trades and minute-by-minute changes affect the market.</LI>
        </UL>
      </Section>
    </ContentPage>
  );
}
