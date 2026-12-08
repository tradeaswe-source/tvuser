// App top bar. Desktop: today's date over the page name (serif), a search field that opens
// the command palette, then language, appearance and notifications in one cluster and your
// avatar. Phones: menu, brand, search and the same cluster. Turns frosted once you scroll.
import React, { useEffect, useState } from "react";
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

const TITLES = {
  "/dashboard": "Home", "/trademain": "Trade", "/trade": "Investment plans", "/copytrade": "Copy trading", "/copy-positions": "Copy trading",
  "/mining": "Mining", "/ai-trader": "AI Smart Trader", "/assets": "My assets", "/invest": "Investing", "/real-estate": "Real estate",
  "/staking": "Staking", "/deposite": "Deposit", "/deposit/crypto": "Deposit crypto", "/withdraw": "Withdraw", "/convert": "Convert",
  "/wallet": "All assets", "/transactionhistory": "History", "/cold-storage": "Cold storage", "/cards": "Cards", "/rewards": "Rewards",
  "/wallets": "Connect wallet", "/settings": "Settings", "/accountupgrade": "Upgrade", "/signal-packages": "Signal packages",
  "/notification": "Notifications", "/support": "Support", "/opensupport": "Support", "/referrals": "Refer & earn", "/payment": "Payment",
  "/signal-payment": "Payment", "/markets/forex": "Forex", "/markets/commodities": "Commodities", "/markets/indices": "Indices",
  "/markets/bonds": "Bonds & T-bills", "/markets/etfs": "ETFs", "/markets/futures": "Futures", "/markets": "Markets", "/nfts": "NFTs"
};

function MenuButton({ open, onClick }) {
  return (
    <button type="button" data-no-busy onClick={onClick} aria-label="Open menu" aria-expanded={open} className="topbar-btn !rounded-[12px] lg:hidden">
      <span className="relative w-[18px] h-3.5" aria-hidden>
        <span className={`menu-line top-0 ${open ? "translate-y-[6px] rotate-45" : ""}`} />
        <span className={`menu-line top-[6px] w-3 ${open ? "opacity-0" : ""}`} />
        <span className={`menu-line top-3 ${open ? "-translate-y-[6px] -rotate-45" : ""}`} />
      </span>
    </button>
  );
}

const today = () => new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

const TopNavBar = () => {
  const { isOpen, toggleSidebar } = useSidebar();
  const { user } = useUserAuth();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const title = TITLES[pathname] || TITLES[`/${pathname.split("/")[1]}`] || "";

  return (
    <>
      <header className={`topbar tv-top sticky top-0 z-[800] w-full flex items-center gap-2 lg:gap-4 px-4 lg:px-8 ${scrolled ? "is-scrolled" : ""}`}>
        <MenuButton open={isOpen} onClick={toggleSidebar} />
        <Link to="/dashboard" className="flex items-center gap-2 min-w-0 lg:hidden ml-1">
          <BrandLogo className="w-7 h-7 shrink-0" />
        </Link>
        <div key={title} className="hidden lg:block min-w-0 topbar-title">
          <p className="tv-eyebrow">{today()}</p>
          <p className="tv-page-title mt-1 truncate">{title}</p>
        </div>

        <button type="button" data-no-busy onClick={openCommandPalette} className="tv-search hidden md:inline-flex ml-auto lg:ml-auto" aria-label="Search pages">
          <Search className="w-4 h-4" />
          <span>Search pages…</span>
          <span className="tv-kbd">{isMac ? "⌘" : "Ctrl"} K</span>
        </button>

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
