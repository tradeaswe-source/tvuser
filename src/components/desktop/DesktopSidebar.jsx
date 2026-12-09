// Desktop navigation (1024px and wider): a slim icon rail of sections beside a panel that
// lists the open section's pages. The panel folds away to leave just the rail; the choice is
// remembered on this device. Phones never see it (`.tv-side` only shows from 1024px) and
// keep their tab bar and drawer, which reuse NAV_GROUPS.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Gem, TrendingUp, Bot, Users, Cpu, PieChart, Layers,
  ArrowDownToLine, ArrowUpFromLine, History, Snowflake, CreditCard, Wallet, Trophy,
  User, Crown, Bell, LifeBuoy, Gift, LogOut, Sparkles, PanelLeftClose, PanelLeftOpen,
  Banknote, Fuel, BarChart3, Landmark, Boxes, CalendarClock, CandlestickChart, Globe2, Sprout, Coins, UserCircle2,
} from "lucide-react";
import UserAvatar from "../UserAvatar";
import { BrandLogo } from "../../lib/useBrand";
import { useUserAuth } from "../../context/UserAuthContext";
import { useBalance } from "../../context/BalanceContext";
import { formatMoney } from "../products/ui";
import { useTicker, fmtPrice } from "../../lib/useTicker";

export const NAV_GROUPS = [
  { key: "home", title: "Overview", icon: LayoutDashboard, items: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/assets", label: "My assets", icon: Gem },
  ] },
  { key: "trade", title: "Trade", icon: CandlestickChart, items: [
    { to: "/trademain", label: "Live trading", icon: TrendingUp },
    { to: "/trade", label: "Investment plans", icon: Bot },
    { to: "/copytrade", label: "Copy trading", icon: Users, also: ["/copy-positions"] },
    { to: "/ai-trader", label: "AI Smart Trader", icon: Sparkles },
    { to: "/mining", label: "Mining", icon: Cpu },
  ] },
  // Each opens the Trade screen on that market type (prices and markets from Admin → Tradable markets).
  { key: "markets", title: "Markets", icon: Globe2, items: [
    { to: "/markets/forex", label: "Forex", icon: Banknote },
    { to: "/markets/commodities", label: "Commodities", icon: Fuel },
    { to: "/markets/indices", label: "Indices", icon: BarChart3 },
    { to: "/markets/bonds", label: "Bonds & T-bills", icon: Landmark },
    { to: "/markets/etfs", label: "ETFs", icon: Boxes },
    { to: "/markets/futures", label: "Futures", icon: CalendarClock },
  ] },
  { key: "grow", title: "Grow", icon: Sprout, items: [
    { to: "/invest", label: "Stocks", icon: PieChart },
    { to: "/staking", label: "Staking", icon: Layers },
  ] },
  { key: "money", title: "Money", icon: Coins, items: [
    { to: "/deposite", label: "Deposit", icon: ArrowDownToLine, also: ["/deposit/"] },
    { to: "/withdraw", label: "Withdraw", icon: ArrowUpFromLine },
    { to: "/transactionhistory", label: "Transactions", icon: History },
    { to: "/cold-storage", label: "Cold storage", icon: Snowflake },
    { to: "/cards", label: "Cards", icon: CreditCard },
    { to: "/rewards", label: "Rewards", icon: Trophy },
    { to: "/wallets", label: "Connect wallet", icon: Wallet },
  ] },
  { key: "account", title: "Account", icon: UserCircle2, items: [
    { to: "/settings", label: "Profile", icon: User },
    { to: "/accountupgrade", label: "Upgrade account", icon: Crown },
    { to: "/notification", label: "Notifications", icon: Bell },
    { to: "/support", label: "Support", icon: LifeBuoy, also: ["/opensupport"] },
    { to: "/referrals", label: "Referrals", icon: Gift },
  ] },
];

export const isNavOn = (pathname, it) => pathname === it.to || pathname.startsWith(`${it.to}/`) || (it.also || []).some((p) => pathname.startsWith(p));
/** The section a path belongs to (falls back to Overview). */
export const groupOf = (pathname) => NAV_GROUPS.find((g) => g.items.some((it) => isNavOn(pathname, it))) || NAV_GROUPS[0];

// Rail 64px + panel 232px. Folded leaves the rail only. The content follows via --sb-w.
const FOLD_KEY = "tv:sidebar-folded";
const readFolded = () => { try { return localStorage.getItem(FOLD_KEY) === "1"; } catch { return false; } };

function Ticker() {
  const rows = useTicker();
  return (
    <div className="tv-ticker" aria-label="Market prices">
      {(rows || [{ symbol: "BTC" }, { symbol: "ETH" }, { symbol: "SOL" }]).map((r) => (
        <Link key={r.symbol} to="/trademain" className="tv-ticker-row">
          <span className="tv-ticker-sym">{r.symbol}</span>
          <span className="tv-ticker-px tabular-nums">{r.price ? fmtPrice(r.price) : "—"}</span>
          <span className={`tv-ticker-ch tabular-nums ${r.change == null ? "" : r.change >= 0 ? "is-up" : "is-down"}`}>
            {r.change == null ? "" : `${r.change >= 0 ? "+" : ""}${r.change.toFixed(2)}%`}
          </span>
        </Link>
      ))}
    </div>
  );
}

export default function DesktopSidebar() {
  const { pathname } = useLocation();
  const { user, logout } = useUserAuth();
  const { balance, currency } = useBalance() || {};
  const [folded, setFolded] = useState(readFolded);
  const [openKey, setOpenKey] = useState(() => groupOf(pathname).key);
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "";
  const here = groupOf(pathname);
  const open = NAV_GROUPS.find((g) => g.key === openKey) || here;

  // Navigating elsewhere brings the panel back to the section you are in.
  useEffect(() => { setOpenKey(groupOf(pathname).key); }, [pathname]);
  useEffect(() => {
    document.documentElement.style.setProperty("--sb-w", folded ? "64px" : "296px");
    try { localStorage.setItem(FOLD_KEY, folded ? "1" : "0"); } catch { /* private mode */ }
  }, [folded]);

  const pickGroup = (g) => {
    setOpenKey(g.key);
    if (folded) setFolded(false);
  };

  return (
    <aside className={`tv-side ${folded ? "is-folded" : ""}`} aria-label="Main navigation">
      {/* Rail: brand, sections, then you */}
      <div className="tv-rail">
        <Link to="/dashboard" className="tv-rail-brand" aria-label="Home"><BrandLogo square className="w-7 h-7" /></Link>
        <nav className="tv-rail-nav" aria-label="Sections">
          {NAV_GROUPS.map((g) => (
            <button key={g.key} type="button" data-no-busy onClick={() => pickGroup(g)} data-tip={g.title}
              aria-pressed={open.key === g.key && !folded}
              className={`tv-rail-btn tv-tip ${here.key === g.key ? "is-here" : ""} ${open.key === g.key && !folded ? "is-open" : ""}`}>
              <g.icon className="w-[18px] h-[18px]" strokeWidth={1.8} />
            </button>
          ))}
        </nav>
        <div className="tv-rail-foot">
          <button type="button" data-no-busy onClick={() => setFolded((v) => !v)} className="tv-rail-btn tv-tip"
            data-tip={folded ? "Show menu" : "Hide menu"} aria-label={folded ? "Show menu" : "Hide menu"} aria-expanded={!folded}>
            {folded ? <PanelLeftOpen className="w-[18px] h-[18px]" strokeWidth={1.8} /> : <PanelLeftClose className="w-[18px] h-[18px]" strokeWidth={1.8} />}
          </button>
          <Link to="/settings" className="tv-rail-me tv-tip" data-tip={name || "Your account"} aria-label="Your profile">
            <UserAvatar user={user} className="w-full h-full flex items-center justify-center" initialsClassName="bg-blue-600/20 text-blue-300 flex items-center justify-center text-[11px] font-semibold" />
          </Link>
        </div>
      </div>

      {/* Panel: the open section */}
      <div className="tv-panel" aria-hidden={folded}>
        <div className="tv-panel-head">
          <p className="tv-panel-kicker">Section</p>
          <p key={open.key} className="tv-panel-title">{open.title}</p>
        </div>
        <ul key={open.key} className="tv-panel-list">
          {open.items.map((it, i) => {
            const on = isNavOn(pathname, it);
            return (
              <li key={it.to} style={{ animationDelay: `${i * 35}ms` }}>
                <Link to={it.to} aria-current={on ? "page" : undefined} tabIndex={folded ? -1 : undefined} className={`tv-panel-link ${on ? "is-on" : ""}`}>
                  <it.icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                  <span className="truncate">{it.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="tv-panel-foot">
          <Link to="/wallet" tabIndex={folded ? -1 : undefined} className="tv-equity">
            <span className="tv-panel-kicker">Account balance</span>
            <span className="tv-equity-value tabular-nums">{currency ? formatMoney(balance || 0, currency) : "—"}</span>
            <span className="tv-equity-plan"><Crown className="w-3 h-3" />{user?.accountTypeName || "Basic"}</span>
          </Link>
          <Ticker />
          <button type="button" tabIndex={folded ? -1 : undefined} onClick={() => logout?.()} className="tv-panel-out">
            <LogOut className="w-4 h-4" />Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
