// Disclaimer (Section 7 of the spec).

import { AlertTriangle } from 'lucide-react';
import { ContentPage, Section, P, UL, LI } from './ContentPage';

export function DisclaimerScreen() {
  return (
    <ContentPage title="Disclaimer" subtitle="Please read before trading">
      <div className="flex gap-3 p-4 rounded-2xl bg-warning-100 dark:bg-warning-500/10 border border-warning-200 dark:border-warning-500/20">
        <AlertTriangle size={20} className="text-warning-600 dark:text-warning-400 shrink-0 mt-0.5" />
        <p className="text-sm text-warning-800 dark:text-warning-200 font-medium">
          Futfex is a virtual trading game. Nothing on this app is real financial advice or a real security.
        </p>
      </div>

      <Section title="Virtual game economy">
        <P>
          Balances, shares, prices, and market trades in Futfex are virtual. The Feature Store may list optional GBP-priced purchases, but checkout is not active in this version. Purchased FXD and game features cannot be withdrawn, transferred, or exchanged for cash. Portfolio balances are not deposits or real currency.
        </P>
      </Section>

      <Section title="Not securities">
        <P>
          The "shares" you buy and sell in clubs are not equity, stock, bonds, derivatives, or any other financial instrument. They confer no ownership, voting rights, dividends, or claim on any club, league, or entity. They are virtual tokens within a game.
        </P>
      </Section>

      <Section title="Not financial advice">
        <P>
          Nothing in this app \u2014 prices, valuations, commentary, the "How is this valued?" explainer, or any future AI-generated narrative \u2014 constitutes financial or trading advice. It's for entertainment and education only.
        </P>
      </Section>

      <Section title="Prices are simulated">
        <P>
          Share prices reflect the starting valuation, final regular-season position, player-held shares, trades, and small random changes. They do not reflect any real market, real club valuation, or real-world trading activity.
        </P>
      </Section>

      <Section title="Data accuracy">
        <UL>
          <LI>Club data (standings, fixtures, players) is mock data for the demo and may not match real-world results.</LI>
          <LI>When live data is enabled, it's sourced from third-party providers and may be delayed or inaccurate.</LI>
          <LI>We're not affiliated with, endorsed by, or sponsored by any club, league, or governing body.</LI>
        </UL>
      </Section>

      <Section title="Your responsibility">
        <P>
          You use this app for fun. Don't make any real financial decision based on what you see here. Consult a licensed professional before making financial decisions.
        </P>
      </Section>

      <p className="text-xs text-ink-400 pt-2">Last updated: {new Date().getFullYear()}</p>
    </ContentPage>
  );
}
