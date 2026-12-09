// Phone drawer (below 1024px): the same design as the desktop sidebar (tv-sb-* in identity.css).
// Slides in from the left, closes on the backdrop, Escape, a swipe left or any navigation.
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { X, LogOut, Crown, Plus, BadgeCheck } from "lucide-react";
import { useSidebar } from "../../context/SidebarContext";
import { useUserAuth } from "../../context/UserAuthContext";
import { useBalance } from "../../context/BalanceContext";
import { NAV_GROUPS, isNavOn } from "../desktop/DesktopSidebar";
import { ModeSwitch } from "../navigation/ModeToggle";
import { formatMoney } from "../products/ui";
import UserAvatar from "../UserAvatar";
import useBrand, { BrandLogo } from "../../lib/useBrand";

function SideBar() {
  const { isOpen, toggleSidebar } = useSidebar();
  const { user, logout } = useUserAuth();
  const balance = useBalance();
  const { pathname } = useLocation();
  const brand = useBrand();
  const [mounted, setMounted] = useState(isOpen);
  const [leaving, setLeaving] = useState(false);
  const touch = useRef(null);
  const panel = useRef(null);

  // Keep the drawer on screen while it animates out.
  useEffect(() => {
    if (isOpen) { setMounted(true); setLeaving(false); return undefined; }
    if (!mounted) return undefined;
    setLeaving(true);
    const t = setTimeout(() => { setMounted(false); setLeaving(false); }, 260);
    return () => clearTimeout(t);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => { if (isOpen) toggleSidebar(); };
  useEffect(() => { close(); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mounted) return null;

  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "";
  const verified = !!user?.verification?.identityVerified;
  let i = 0; // running index for the staggered entrance

  // Swipe left to close.
  const onTouchStart = (e) => { touch.current = { x: e.touches[0].clientX, dx: 0 }; };
  const onTouchMove = (e) => {
    if (!touch.current) return;
    const dx = Math.min(0, e.touches[0].clientX - touch.current.x);
    touch.current.dx = dx;
    if (panel.current) panel.current.style.transform = `translateX(${dx}px)`;
  };
  const onTouchEnd = () => {
    const dx = touch.current?.dx || 0;
    touch.current = null;
    if (panel.current) panel.current.style.transform = "";
    if (dx < -70) close();
  };

  return (
    <div className="lg:hidden fixed inset-0 z-[9998]" role="dialog" aria-modal="true" aria-label="Menu">
      <div className={`absolute inset-0 bg-black/55 backdrop-blur-[3px] ${leaving ? "drawer-fade-out" : "drawer-fade-in"}`} onClick={close} />
      <nav ref={panel} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
        className={`drawer tv-drawer absolute top-0 left-0 h-full w-[min(86vw,320px)] shadow-2xl ${leaving ? "drawer-out" : "drawer-in"}`}>
        {/* Same layout as the desktop sidebar: brand, balance, menu, deposit, you */}
        <div className="tv-sb-head">
          <Link to="/dashboard" className="tv-sb-brand" aria-label="Home">
            <BrandLogo square className="w-7 h-7 shrink-0" />
            <span className="tv-sb-name">{brand || "Dashboard"}</span>
          </Link>
          <button type="button" data-no-busy onClick={close} className="tv-sb-fold" aria-label="Close menu"><X className="w-[17px] h-[17px]" /></button>
        </div>

        <Link to="/wallet" className="tv-sb-stat drawer-item" style={{ animationDelay: "40ms" }}>
          <span className="tv-sb-kicker">Available balance</span>
          <span className="tv-sb-stat-row">
            <span className="tv-sb-stat-value tabular-nums">{balance?.currency ? formatMoney(balance.balance || 0, balance.currency) : "—"}</span>
            {verified
              ? <span className="tv-sb-chip is-ok"><BadgeCheck className="w-3 h-3" />Verified</span>
              : <span className="tv-sb-chip"><Crown className="w-3 h-3" />{user?.accountTypeName || "Basic"}</span>}
          </span>
        </Link>

        <div className="tv-sb-nav overscroll-contain">
          {NAV_GROUPS.map((g) => (
            <div key={g.key} className="tv-sb-group">
              <p className="tv-sb-kicker tv-sb-group-title drawer-item" style={{ animationDelay: `${60 + i++ * 16}ms` }}>{g.title}</p>
              {g.items.map((it) => {
                const on = isNavOn(pathname, it);
                return (
                  <Link key={it.to} to={it.to} aria-current={on ? "page" : undefined} style={{ animationDelay: `${60 + i++ * 16}ms` }}
                    className={`tv-sb-item drawer-item ${on ? "is-on" : ""}`}>
                    <it.icon className="w-[17px] h-[17px] shrink-0" strokeWidth={2} />
                    <span className="tv-sb-label">{it.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        <div className="tv-sb-foot pb-[calc(env(safe-area-inset-bottom)+4px)]">
          <ModeSwitch />
          <Link to="/deposite" className="tv-sb-deposit"><Plus className="w-4 h-4 shrink-0" strokeWidth={2.4} />Deposit</Link>
          <div className="tv-sb-me">
            <Link to="/settings" className="tv-sb-avatar" aria-label="Your profile">
              <UserAvatar user={user} className="w-full h-full flex items-center justify-center" initialsClassName="tv-sb-initials" />
            </Link>
            <Link to="/settings" className="tv-sb-who">
              <span className="tv-sb-who-name">{name}</span>
              <span className="tv-sb-who-sub">{verified ? "Verified investor" : "Investor"}</span>
            </Link>
            <button type="button" onClick={() => logout?.()} className="tv-sb-out" aria-label="Sign out" title="Sign out"><LogOut className="w-4 h-4" /></button>
          </div>
        </div>
      </nav>
    </div>
  );
}

export default SideBar;
