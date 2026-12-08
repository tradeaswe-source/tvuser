// Phone tab bar: docked to the bottom edge. The active tab sits in a tinted pill, the raised
// squircle "+" key opens Quick actions as a bottom sheet (and turns into a close key), and
// the bar tucks away while you scroll down and returns when you scroll up.
import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowDownToLine, ArrowUpFromLine, Bot, Copy, Coins, Building2,
  LineChart, Cpu, CreditCard, Lock, Wallet, X, PieChart, Trophy, ArrowLeftRight, History, Plus
} from "lucide-react";
import "./Navbar.css";
import Duo from "./components/icons/Duo";

const TABS = [
  { to: "/dashboard", label: "Home", icon: "home" },
  { to: "/trademain", label: "Trade", icon: "chart", also: ["/trade"] },
  null, // centre action button
  { to: "/support", label: "Support", icon: "support", also: ["/opensupport"] },
  { to: "/settings", label: "Profile", icon: "user" }
];

const ACTIONS = [
  { to: "/deposite", label: "Deposit", icon: ArrowDownToLine, tone: "blue" },
  { to: "/withdraw", label: "Withdraw", icon: ArrowUpFromLine, tone: "violet" },
  { to: "/convert", label: "Convert", icon: ArrowLeftRight, tone: "emerald" },
  { to: "/transactionhistory", label: "History", icon: History, tone: "slate" },
  { to: "/trade", label: "Bots", icon: Bot, tone: "sky" },
  { to: "/copytrade", label: "Copy", icon: Copy, tone: "blue" },
  { to: "/staking", label: "Stake", icon: Coins, tone: "amber" },
  { to: "/invest", label: "Stocks", icon: LineChart, tone: "emerald" },
  { to: "/real-estate", label: "Real estate", icon: Building2, tone: "rose" },
  { to: "/mining", label: "Mining", icon: Cpu, tone: "amber" },
  { to: "/cards", label: "Cards", icon: CreditCard, tone: "violet" },
  { to: "/rewards", label: "Rewards", icon: Trophy, tone: "amber" },
  { to: "/assets", label: "Portfolio", icon: PieChart, tone: "sky" },
  { to: "/wallets", label: "Wallets", icon: Wallet, tone: "slate" },
  { to: "/cold-storage", label: "Vault", icon: Lock, tone: "rose" }
];

function QuickActions({ onClose }) {
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const close = (to) => {
    setLeaving(true);
    setTimeout(() => { onClose(); if (to) navigate(to); }, 180);
  };
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="fixed inset-0 z-[1100]" role="dialog" aria-modal="true" aria-label="Quick actions">
      <div className={`absolute inset-0 bg-black/55 backdrop-blur-[3px] ${leaving ? "qa-fade-out" : "qa-fade-in"}`} onClick={() => close()} />
      <div className={`qa-sheet tv-sheet absolute ${leaving ? "qa-sheet-out" : "qa-sheet-in"}`}>
        <div className="tv-grab" aria-hidden />
        <div className="flex items-center justify-between mb-4 px-1">
          <div><p className="tv-display text-[24px] leading-none text-zinc-100">Quick <em>actions</em></p><p className="text-[11px] text-neutral-500 mt-1">Everything, one tap away</p></div>
          <button type="button" data-no-busy onClick={() => close()} className="topbar-btn !w-8 !h-8" aria-label="Close"><X className="w-3.5 h-3.5" /></button>
        </div>
        <div className="grid grid-cols-5 gap-y-3.5 gap-x-1">
          {ACTIONS.map((a, i) => (
            <button key={a.to + a.label} type="button" data-no-busy onClick={() => close(a.to)}
              className="flex flex-col items-center gap-1.5 qa-item active:scale-90 transition-transform" style={{ animationDelay: `${50 + i * 18}ms` }}>
              <span className={`qa-tile tone-${a.tone}`}><a.icon className="w-5 h-5" strokeWidth={1.9} /></span>
              <span className="text-[10px] font-medium text-neutral-400 leading-tight text-center">{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const Navbar = ({ style = {} }) => {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => { setOpen(false); setHidden(false); }, [location.pathname]);

  const activeTab = TABS.find((t) => t && (location.pathname === t.to || (t.also || []).some((p) => location.pathname.startsWith(p))));

  // Tuck away while scrolling down, come back on scroll up (or near the top / bottom).
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const on = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const nearBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 40;
        if (y < 80 || nearBottom) setHidden(false);
        else if (y > last + 6) setHidden(true);
        else if (y < last - 6) setHidden(false);
        last = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <>
      {open && <QuickActions onClose={() => setOpen(false)} />}
      <nav className={`tv-tabbar ${hidden && !open ? "is-hidden" : ""}`} style={style} aria-label="Main">
        <div className="tv-tabbar-row">
          {TABS.map((t) => {
            if (!t) {
              return (
                <button key="action" type="button" data-no-busy className={`tv-fab ${open ? "is-open" : ""}`} onClick={() => setOpen((v) => !v)}
                  aria-label={open ? "Close quick actions" : "Quick actions"} aria-expanded={open}>
                  <Plus className="w-6 h-6" strokeWidth={2.2} />
                </button>
              );
            }
            const active = activeTab === t;
            return (
              <Link key={t.to} to={t.to} className={`tv-tab ${active ? "is-on" : ""}`} aria-current={active ? "page" : undefined}>
                <span className="tv-tab-pill"><Duo key={active ? "on" : "off"} name={t.icon} size={22} soft={active ? 0.35 : 0} className="nav-icon" /></span>
                <span className="tv-tab-label">{t.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default Navbar;
