// App top bar: a flush, frosted strip. Desktop: section / page breadcrumb, a search field
// that opens the command palette, a live price tape, then language, appearance and
// notifications, and your avatar. Phones: menu, brand, search and the same controls.
import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Search } from "lucide-react";
import { useSidebar } from "../../context/SidebarContext";
import { useUserAuth } from "../../context/UserAuthContext";
import LanguageDropdown from "./LanguageDropdown";
import NotificationDropdown from "../notification/NotificationDropdown";
import ModeToggle from "./ModeToggle";
import UserAvatar from "../UserAvatar";
import CommandPalette, { openCommandPalette, isMac } from "./CommandPalette";
import { BrandLogo } from "../../lib/useBrand";
import { groupOf } from "../desktop/DesktopSidebar";
import { useTicker, fmtPrice } from "../../lib/useTicker";

const TITLES = {
  "/dashboard": "Dashboard", "/trademain": "Live trading", "/trade": "Investment plans", "/copytrade": "Copy trading", "/copy-positions": "Copy trading",
  "/mining": "Mining", "/ai-trader": "AI Smart Trader", "/assets": "My assets", "/invest": "Stocks",
  "/staking": "Staking", "/deposite": "Deposit", "/deposit/crypto": "Deposit crypto", "/withdraw": "Withdraw", "/convert": "Convert",
  "/wallet": "All assets", "/transactionhistory": "Transactions", "/cold-storage": "Cold storage", "/cards": "Cards", "/rewards": "Rewards",
  "/wallets": "Connect wallet", "/settings": "Profile", "/accountupgrade": "Upgrade account",
  "/notification": "Notifications", "/support": "Support", "/opensupport": "Support", "/referrals": "Referrals", "/payment": "Payment",
  "/markets/forex": "Forex", "/markets/commodities": "Commodities", "/markets/indices": "Indices",
  "/markets/bonds": "Bonds & T-bills", "/markets/etfs": "ETFs", "/markets/futures": "Futures", "/markets": "Markets"
};

function MenuButton({ open, onClick }) {
  return (
    <button type="button" data-no-busy onClick={onClick} aria-label="Open menu" aria-expanded={open} className="topbar-btn !rounded-[10px] lg:hidden">
      <span className="relative w-[18px] h-3.5" aria-hidden>
        <span className={`menu-line top-0 ${open ? "translate-y-[6px] rotate-45" : ""}`} />
        <span className={`menu-line top-[6px] w-3 ${open ? "opacity-0" : ""}`} />
        <span className={`menu-line top-3 ${open ? "-translate-y-[6px] -rotate-45" : ""}`} />
      </span>
    </button>
  );
}

function Tape() {
  const rows = useTicker();
  if (!rows) return null;
  return (
    <div className="tv-tape hidden xl:flex" aria-label="Market prices">
      {rows.map((r) => (
        <Link key={r.symbol} to="/trademain">
          <b>{r.symbol}</b>
          <span className="px tabular-nums">{fmtPrice(r.price)}</span>
          <span className={`tabular-nums ${r.change >= 0 ? "up" : "down"}`}>{r.change >= 0 ? "+" : ""}{r.change.toFixed(2)}%</span>
        </Link>
      ))}
    </div>
  );
}

const TopNavBar = () => {
  const { isOpen, toggleSidebar } = useSidebar();
  const { user } = useUserAuth();
  const { pathname } = useLocation();
  const title = TITLES[pathname] || TITLES[`/${pathname.split("/")[1]}`] || "";
  const section = groupOf(pathname).title;

  return (
    <>
      <header className="topbar tv-top sticky top-0 z-[800] w-full flex items-center gap-2 lg:gap-4 px-4 lg:px-6">
        <MenuButton open={isOpen} onClick={toggleSidebar} />
        <Link to="/dashboard" className="flex items-center gap-2 min-w-0 lg:hidden ml-1">
          <BrandLogo className="w-7 h-7 shrink-0" />
        </Link>
        <div key={title} className="hidden lg:flex tv-crumb topbar-title">
          <span className="tv-crumb-section">{section}</span>
          <span className="tv-crumb-sep">/</span>
          <span className="tv-page-title truncate">{title}</span>
        </div>

        <button type="button" data-no-busy onClick={openCommandPalette} className="tv-search hidden md:inline-flex ml-auto" aria-label="Search pages">
          <Search className="w-4 h-4" />
          <span>Search pages…</span>
          <span className="tv-kbd">{isMac ? "⌘" : "Ctrl"} K</span>
        </button>

        <Tape />

        <div className="ml-auto md:ml-0 flex items-center gap-2">
          <div className="tv-cluster">
            <button type="button" data-no-busy onClick={openCommandPalette} className="topbar-btn md:hidden" aria-label="Search pages"><Search className="w-[17px] h-[17px]" /></button>
            <LanguageDropdown variant="icon" />
            <ModeToggle />
            <NotificationDropdown />
          </div>
          <Link to="/settings" aria-label="Your profile and settings" className="topbar-avatar overflow-hidden"><UserAvatar user={user} className="w-full h-full flex items-center justify-center" /></Link>
        </div>
      </header>
      <CommandPalette />
    </>
  );
};

export default TopNavBar;
