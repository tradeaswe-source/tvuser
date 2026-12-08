"use client";
import React from "react";

import { CopyTrades } from "./Dash";
import TradingChart from "./TradingChart";
import { useDesktop, DesktopPositions } from "../desktop/DashboardExtras";
import { Welcome, BalanceDeck, MoneyKeys, Performance, Holdings, Allocation, Movers, Timeline, useActivity } from "./Ledger";
import { AlertStack, useAccountAlerts } from "./Alerts";

// Section break: heading with a hairline running out to the right ("Markets", "Trade").
const Section = ({ children }) => <p className="lg-section"><span>{children}</span></p>;

// Essentials first, before any scrolling: alerts (one compact deck), hello + money actions,
// then the balance cards. Then how it's moving and how it's split, what you own and what
// happened, the market, and trading.
function HomeDashboard() {
  const desktop = useDesktop();
  const activity = useActivity(8);
  const alerts = useAccountAlerts(activity);
  const twoCol = "grid grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start";

  if (desktop) {
    return (
      <section className="w-full max-w-[1320px] mx-auto px-8 pt-3 pb-14 text-white space-y-4">
        <AlertStack alerts={alerts} />
        <Welcome desktop />
        <BalanceDeck desktop />
        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_360px] gap-4 items-stretch">
          <Performance desktop />
          <Allocation />
        </div>
        <div className={twoCol}>
          <Holdings desktop />
          <Timeline activity={activity} />
        </div>
        <Section>Markets</Section>
        <Movers desktop />
        <Section>Trade</Section>
        <TradingChart />
        <DesktopPositions />
        <CopyTrades limit={6} />
      </section>
    );
  }

  return (
    <section className="overflow-x-hidden px-3.5 sm:px-5 pb-35 pt-2 sm:pt-4 mx-auto w-full max-w-[440px] md:max-w-[640px] text-white">
      <div className="space-y-4 w-full">
        <AlertStack alerts={alerts} />
        <Welcome />
        <BalanceDeck />
        <MoneyKeys />
        <Performance />
        <Holdings limit={5} />
        <Allocation />
        <Section>Markets</Section>
        <Movers />
        <Timeline activity={activity} />
        <Section>Trade</Section>
        <TradingChart />
        <CopyTrades limit={4} />
      </div>
    </section>
  );
}

export default HomeDashboard;
