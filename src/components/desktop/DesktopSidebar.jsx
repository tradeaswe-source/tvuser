// Desktop-only navigation (1024px and wider). Phones never see it: `.tv-side` only
// displays from 1024px (identity.css), and the phone keeps its tab bar and drawer.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronsLeft } from "lucide-react";
import {
  LayoutDashboard, Gem, TrendingUp, Bot, Users, Cpu, PieChart, Building2, Layers,
  ArrowDownToLine, ArrowUpFromLine, History, Snowflake, CreditCard, Wallet, Trophy,
  User, Crown, Signal, Bell, LifeBuoy, Gift, LogOut, Sparkles,
  Banknote, Fuel, BarChart3, Landmark, Boxes, CalendarClock, Hexagon,
} from "lucide-react";
import UserAvatar from "../UserAvatar";
import { BrandLogo } from "../../lib/useBrand";
import { useUserAuth } from "../../context/UserAuthContext";

export const NAV_GROUPS = [
  { title: null, items: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/assets", label: "My assets", icon: Gem },
  ] },
  { title: "Trade", items: [
    { to: "/trademain", label: "Live trading", icon: TrendingUp },
    { to: "/trade", label: "Investment plans", icon: Bot },
    { to: "/copytrade", label: "Copy trading", icon: Users, also: ["/copy-positions"] },
    { to: "/ai-trader", label: "AI Smart Trader", icon: Sparkles },
    { to: "/mining", label: "Mining", icon: Cpu },
  ] },
  // Each opens the Trade screen on that market type (prices and markets from Admin → Tradable markets).
  { title: "Markets", items: [
    { to: "/markets/forex", label: "Forex", icon: Banknote },
    { to: "/markets/commodities", label: "Commodities", icon: Fuel },
    { to: "/markets/indices", label: "Indices", icon: BarChart3 },
    { to: "/markets/bonds", label: "Bonds & T-bills", icon: Landmark },
    { to: "/markets/etfs", label: "ETFs", icon: Boxes },
    { to: "/markets/futures", label: "Futures", icon: CalendarClock },
    { to: "/nfts", label: "NFTs", icon: Hexagon },
  ] },
  { title: "Invest", items: [
    { to: "/invest", label: "Investing", icon: PieChart },
    { to: "/real-estate", label: "Real estate", icon: Building2 },
    { to: "/staking", label: "Staking", icon: Layers },
  ] },
  { title: "Money", items: [
    { to: "/deposite", label: "Deposit", icon: ArrowDownToLine },
    { to: "/withdraw", label: "Withdraw", icon: ArrowUpFromLine },
    { to: "/transactionhistory", label: "Transactions", icon: History },
    { to: "/cold-storage", label: "Cold storage", icon: Snowflake },
    { to: "/cards", label: "Cards", icon: CreditCard },
    { to: "/rewards", label: "Rewards", icon: Trophy },
    { to: "/wallets", label: "Connect wallet", icon: Wallet },
  ] },
  { title: "Account", items: [
    { to: "/settings", label: "Profile", icon: User },
    { to: "/accountupgrade", label: "Upgrade account", icon: Crown },
    { to: "/signal-packages", label: "Signal packages", icon: Signal },
    { to: "/notification", label: "Notifications", icon: Bell },
    { to: "/support", label: "Support", icon: LifeBuoy, also: ["/opensupport"] },
    { to: "/referrals", label: "Referrals", icon: Gift },
  ] },
];

// The sidebar can fold into a 72px icon rail; the choice is remembered on this device.
// The page content follows through the --sb-w variable (see identity.css → .tv-shell).
const FOLD_KEY = "tv:sidebar-folded";
const readFolded = () => { try { return localStorage.getItem(FOLD_KEY) === "1"; } catch { return false; } };

export default function DesktopSidebar() {
  const { pathname } = useLocation();
  const { user, logout } = useUserAuth();
  const [folded, setFolded] = useState(readFolded);
  const isOn = (it) => pathname === it.to || pathname.startsWith(`${it.to}/`) || (it.also || []).some((p) => pathname.startsWith(p));
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "";

  useEffect(() => {
    document.documentElement.style.setProperty("--sb-w", folded ? "96px" : "268px");
    try { localStorage.setItem(FOLD_KEY, folded ? "1" : "0"); } catch { /* private mode */ }
  }, [folded]);

  return (
    <aside className={`tv-side ${folded ? "is-folded" : ""}`} aria-label="Main navigation">
      <div className="tv-side-head">
        <Link to="/dashboard" className="tv-side-brand flex items-center min-w-0 transition-opacity" aria-label="Home">
          <BrandLogo className="w-8 h-8" />
        </Link>
        <button type="button" data-no-busy onClick={() => setFolded((v) => !v)} className="tv-side-fold"
          aria-label={folded ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!folded} title={folded ? "Expand" : "Collapse"}>
          <ChevronsLeft className="w-4 h-4" />
        </button>
      </div>

      <nav className="tv-side-nav">
        {NAV_GROUPS.map((g, gi) => (
          <div key={gi}>
            {g.title ? <p className="tv-side-title">{g.title}</p> : <div className="h-1" />}
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const on = isOn(it);
                return (
                  <li key={it.to}>
                    <Link to={it.to} aria-current={on ? "page" : undefined} data-tip={it.label}
                      className={`tv-side-link tv-tip ${on ? "is-on" : ""}`}>
                      <span className="tv-side-ico"><it.icon className="w-[15px] h-[15px]" strokeWidth={1.9} /></span>
                      <span className="tv-side-label">{it.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="tv-side-foot">
        <div className="tv-side-me">
          <Link to="/settings" className="tv-tip shrink-0" data-tip={name || "Your account"} aria-label="Your profile">
            <UserAvatar user={user} className="w-9 h-9 tv-squircle shrink-0" initialsClassName="bg-blue-600/20 text-blue-300 flex items-center justify-center text-xs font-semibold" />
          </Link>
          <Link to="/settings" className="tv-side-meta min-w-0 flex-1">
            <p className="text-[13px] font-semibold truncate">{name || "Your account"}</p>
            <p className="text-[11px] text-neutral-500 truncate">{user?.accountTypeName || (user?.email && name !== user.email ? user.email : "View profile")}</p>
          </Link>
          <button type="button" onClick={() => logout?.()} className="tv-side-out w-8 h-8 rounded-[9px] flex items-center justify-center text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition" aria-label="Log out" title="Log out">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
