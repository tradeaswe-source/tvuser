// Desktop navigation (1024px and wider): one column, top to bottom — brand, a balance
// snapshot, the menu in short labelled groups, a Deposit button and your account.
// It can fold to icons only; the choice is remembered on this device. Phones never see it
// (`.tv-side` only shows from 1024px) and keep their tab bar and drawer, which reuse NAV_GROUPS.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Gem, TrendingUp, Bot, Users, Cpu, PieChart, Layers,
  ArrowDownToLine, ArrowUpFromLine, History, Wallet, Trophy,
  User, Crown, Bell, LifeBuoy, Gift, LogOut, Sparkles, PanelLeftClose, PanelLeftOpen, Plus, BadgeCheck,
  Banknote, Fuel, BarChart3, Landmark, Boxes, CalendarClock, CandlestickChart, Globe2, Sprout, Coins, UserCircle2,
} from "lucide-react";
import UserAvatar from "../UserAvatar";
import useBrand, { BrandLogo } from "../../lib/useBrand";
import { useUserAuth } from "../../context/UserAuthContext";
import { useBalance } from "../../context/BalanceContext";
import { formatMoney } from "../products/ui";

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

// Open 264px, folded 76px (icons only). The content follows via --sb-w.
const FOLD_KEY = "tv:sidebar-folded";
const readFolded = () => { try { return localStorage.getItem(FOLD_KEY) === "1"; } catch { return false; } };

export default function DesktopSidebar() {
  const { pathname } = useLocation();
  const { user, logout } = useUserAuth();
  const { balance, currency } = useBalance() || {};
  const brand = useBrand();
  const [folded, setFolded] = useState(readFolded);
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "";
  const verified = !!user?.verification?.identityVerified;
  const tab = folded ? -1 : undefined;

  useEffect(() => {
    document.documentElement.style.setProperty("--sb-w", folded ? "76px" : "264px");
    try { localStorage.setItem(FOLD_KEY, folded ? "1" : "0"); } catch { /* private mode */ }
  }, [folded]);

  return (
    <aside className={`tv-side ${folded ? "is-folded" : ""}`} aria-label="Main navigation">
      <div className="tv-sb-head">
        <Link to="/dashboard" className="tv-sb-brand" aria-label="Home">
          <BrandLogo square className="w-7 h-7 shrink-0" />
          <span className="tv-sb-name">{brand || "Dashboard"}</span>
        </Link>
        <button type="button" data-no-busy onClick={() => setFolded((v) => !v)} className="tv-sb-fold tv-tip"
          data-tip={folded ? "Show menu" : "Hide menu"} aria-label={folded ? "Show menu" : "Hide menu"} aria-expanded={!folded}>
          {folded ? <PanelLeftOpen className="w-[17px] h-[17px]" strokeWidth={1.8} /> : <PanelLeftClose className="w-[17px] h-[17px]" strokeWidth={1.8} />}
        </button>
      </div>

      <Link to="/wallet" tabIndex={tab} className="tv-sb-stat" aria-hidden={folded}>
        <span className="tv-sb-kicker">Available balance</span>
        <span className="tv-sb-stat-row">
          <span className="tv-sb-stat-value tabular-nums">{currency ? formatMoney(balance || 0, currency) : "—"}</span>
          {verified
            ? <span className="tv-sb-chip is-ok"><BadgeCheck className="w-3 h-3" />Verified</span>
            : <span className="tv-sb-chip"><Crown className="w-3 h-3" />{user?.accountTypeName || "Basic"}</span>}
        </span>
      </Link>

      <nav className="tv-sb-nav" aria-label="Menu">
        {NAV_GROUPS.map((g) => (
          <div key={g.key} className="tv-sb-group">
            <p className="tv-sb-kicker tv-sb-group-title">{g.title}</p>
            {g.items.map((it) => {
              const on = isNavOn(pathname, it);
              return (
                <Link key={it.to} to={it.to} aria-current={on ? "page" : undefined} data-tip={it.label}
                  className={`tv-sb-item tv-tip ${on ? "is-on" : ""}`}>
                  <it.icon className="w-[17px] h-[17px] shrink-0" strokeWidth={2} />
                  <span className="tv-sb-label">{it.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="tv-sb-foot">
        <Link to="/deposite" className="tv-sb-deposit tv-tip" data-tip="Deposit">
          <Plus className="w-4 h-4 shrink-0" strokeWidth={2.4} /><span className="tv-sb-label">Deposit</span>
        </Link>
        <div className="tv-sb-me">
          <Link to="/settings" className="tv-sb-avatar" aria-label="Your profile">
            <UserAvatar user={user} className="w-full h-full flex items-center justify-center" initialsClassName="tv-sb-initials" />
          </Link>
          <Link to="/settings" tabIndex={tab} className="tv-sb-who">
            <span className="tv-sb-who-name">{name}</span>
            <span className="tv-sb-who-sub">{verified ? "Verified investor" : "Investor"}</span>
          </Link>
          <button type="button" tabIndex={tab} onClick={() => logout?.()} className="tv-sb-out" aria-label="Sign out" title="Sign out">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
