import React from "react";
import { Link, useLocation } from "react-router-dom";
import { AlertTriangle, ArrowDownToLine, LifeBuoy } from "lucide-react";

// Restricted accounts can still fund their balance and reach support: these pages stay open.
const OPEN_PATHS = ["/deposite", "/deposit/", "/payment", "/support", "/opensupport", "/notification"];
export const isOpenForRestricted = (pathname) => OPEN_PATHS.some((p) => pathname === p || pathname.startsWith(p));

function BlockedNoticeModal({ reason = "Your account has been suspended due to a violation of our terms." }) {
  const { pathname } = useLocation();
  if (isOpenForRestricted(pathname)) {
    return (
      <div className="fixed left-1/2 -translate-x-1/2 bottom-[calc(env(safe-area-inset-bottom)+84px)] lg:bottom-6 z-[850] max-w-[92vw] flex items-center gap-2 px-4 h-10 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[12px] font-semibold backdrop-blur-md">
        <AlertTriangle className="w-4 h-4 shrink-0" /><span className="truncate">Your account is restricted. Deposits and support are still available.</span>
      </div>
    );
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="bg-[var(--dash-panel,var(--card))] border border-white/10 rounded-[24px] p-6 max-w-md w-full text-center shadow-2xl text-zinc-100 relative">
        <div className="flex justify-center mb-4">
          <div className="bg-yellow-500/10 p-4 rounded-full">
            <AlertTriangle className="text-yellow-400 w-8 h-8" />
          </div>
        </div>

        <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-zinc-100 mb-2">Your account is restricted</h2>
        <p className="text-[13px] text-neutral-400 mb-6 whitespace-pre-line">{reason}</p>

        {/* Deposits stay open for every account, restricted or not. */}
        <div className="grid gap-2.5">
          <Link to="/deposite" className="w-full h-11 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-[14px] font-semibold transition inline-flex items-center justify-center gap-2">
            <ArrowDownToLine className="w-4 h-4" />Make a deposit
          </Link>
          <Link to="/support" className="w-full h-11 rounded-full bg-white/[.06] border border-white/10 hover:bg-white/10 text-zinc-100 text-[14px] font-semibold transition inline-flex items-center justify-center gap-2">
            <LifeBuoy className="w-4 h-4" />Contact support
          </Link>
        </div>
      </div>
    </div>
  );
}

export default BlockedNoticeModal;
