// Lock screens for features the admin gates in Site Settings → Access rules:
//   <AccessGate feature="mining">                      — the whole page unlocks after a set deposit (or balance)
//   useLockedAction("trading|copyTrading")             — the page stays open; only the action is locked
//   <AccessGate feature="withdrawal">                   — needs an approved identity verification
// The server enforces the same rules; this only explains them before the user tries.
// If the rules can't be loaded the page is shown as normal.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Lock, ArrowDownToLine, ShieldCheck, LayoutDashboard, CandlestickChart, Users, Cpu } from "lucide-react";
import { accessApi } from "../api/products";
import { formatMoney } from "./products/ui";

let cached = null;
let cachedAt = 0;
const subs = new Set();

/** Access overview, shared by every gate on the page; refreshed every 30 s at most. */
export function useAccess() {
  const [data, setData] = useState(cached);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    subs.add(setData);
    if (!cached || Date.now() - cachedAt > 30000) {
      accessApi.get()
        .then((d) => { cached = d; cachedAt = Date.now(); subs.forEach((fn) => fn(d)); })
        .catch(() => setFailed(true));
    }
    return () => { subs.delete(setData); };
  }, []);
  return { data, failed };
}

const ICONS = { trading: CandlestickChart, copyTrading: Users, mining: Cpu };

function GateShell({ icon: Icon, kicker, title, text, children }) {
  return (
    <div className="access-gate-wrap flex-1 flex items-center justify-center px-4 py-10 lg:py-16">
      <section className="access-gate w-full max-w-[520px]">
        <div className="access-gate-badge"><Icon className="w-6 h-6" strokeWidth={1.8} /><span className="access-gate-lock"><Lock className="w-3 h-3" strokeWidth={2.4} /></span></div>
        <p className="tv-eyebrow mt-6">{kicker}</p>
        <h1 className="tv-display text-[26px] leading-[1.1] mt-2">{title}</h1>
        <p className="text-[13.5px] text-neutral-400 leading-relaxed mt-3">{text}</p>
        {children}
      </section>
    </div>
  );
}

/** The deposit-progress card for a locked feature (page gate and pop-up share it). */
function DepositLock({ s, feature, onClose }) {
  const pct = s.need > 0 ? Math.min(100, (s.have / s.need) * 100) : 100;
  const left = Math.max(0, s.need - s.have);
  const byBalance = s.basis === "balance";
  return (
    <GateShell icon={ICONS[feature] || Lock} kicker={`${s.label} is locked`}
      title={byBalance ? `Hold ${formatMoney(s.need, s.currency)} to unlock ${s.label.toLowerCase()}` : `Deposit ${formatMoney(s.need, s.currency)} to unlock ${s.label.toLowerCase()}`}
      text={byBalance
        ? `${s.label} opens once your account balance reaches ${formatMoney(s.need, s.currency)}. Top up and it unlocks right away.`
        : `${s.label} opens once your deposits add up to ${formatMoney(s.need, s.currency)}. Every approved deposit counts toward it.`}>
      <div className="access-gate-meter mt-6">
        <div className="flex items-baseline justify-between text-[12px]">
          <span className="text-neutral-400">{byBalance ? "Your balance" : "Deposited so far"}</span>
          <span className="tabular-nums"><b className="text-zinc-100 font-semibold">{formatMoney(s.have, s.currency)}</b><span className="text-neutral-500"> / {formatMoney(s.need, s.currency)}</span></span>
        </div>
        <div className="access-gate-bar mt-2.5"><span style={{ width: `${pct}%` }} /></div>
        <p className="text-[12px] text-neutral-500 mt-2.5">{formatMoney(left, s.currency)} to go</p>
      </div>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <Link to="/deposite" className="access-gate-btn is-primary"><ArrowDownToLine className="w-4 h-4" />Deposit now</Link>
        {onClose
          ? <button type="button" onClick={onClose} className="access-gate-btn">Not now</button>
          : <Link to="/dashboard" className="access-gate-btn"><LayoutDashboard className="w-4 h-4" />Dashboard</Link>}
      </div>
    </GateShell>
  );
}

/** Whole-page gate: used where the page itself is locked (mining, withdrawals). */
export default function AccessGate({ feature, children }) {
  const { data, failed } = useAccess();
  if (failed) return children;
  if (!data) {
    return (
      <div className="flex-1 min-h-[60vh] flex items-center justify-center" role="status" aria-label="Loading">
        <span className="w-8 h-8 rounded-full border-2 border-white/10 border-t-blue-500 animate-spin" />
      </div>
    );
  }

  if (feature === "withdrawal") {
    if (data.withdrawal?.ok !== false) return children;
    return (
      <GateShell icon={ShieldCheck} kicker="Withdrawals" title="Verify your identity to withdraw"
        text="For your security, withdrawals open once your identity verification is approved. Upload a valid ID; it usually takes a short while to review. Deposits stay open in the meantime.">
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Link to="/welcome" className="access-gate-btn is-primary"><ShieldCheck className="w-4 h-4" />Verify my identity</Link>
          <Link to="/settings" className="access-gate-btn">Check my status</Link>
        </div>
      </GateShell>
    );
  }

  const s = data.features?.[feature];
  if (!s || s.ok) return children;
  return <DepositLock s={s} feature={feature} />;
}

/**
 * Action-level lock: the page stays open and only the action is held back.
 *   const lock = useLockedAction("copyTrading");
 *   <Button onClick={lock.guard(() => openCopy())}>{lock.locked && <Lock />}Copy</Button>
 *   {lock.prompt}
 * When locked, pressing the button shows the deposit card instead of running the action.
 */
/**
 * Shown in place of an action button while its feature is locked: a formal note with the
 * user's progress and a button to fund the account. Used by the live trading order ticket.
 */
export function FundToUnlock({ info, className = "" }) {
  if (!info) return null;
  const pct = info.need > 0 ? Math.min(100, (info.have / info.need) * 100) : 100;
  const left = Math.max(0, info.need - info.have);
  const byBalance = info.basis === "balance";
  return (
    <div className={`access-fund ${className}`}>
      <div className="flex items-start gap-3">
        <span className="access-fund-ico"><Lock className="w-4 h-4" strokeWidth={2.2} /></span>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-zinc-100">{info.label} is not yet active on your account</p>
          <p className="text-[12px] text-neutral-400 mt-0.5 leading-relaxed">
            {byBalance ? `Requires an account balance of ${formatMoney(info.need, info.currency)}.` : `Activated once your deposits total ${formatMoney(info.need, info.currency)}.`}
          </p>
        </div>
      </div>
      <div className="access-gate-bar mt-3"><span style={{ width: `${pct}%` }} /></div>
      <div className="flex justify-between text-[11px] mt-1.5 tabular-nums">
        <span className="text-neutral-500">{formatMoney(info.have, info.currency)} of {formatMoney(info.need, info.currency)}</span>
        <span className="text-neutral-400">{formatMoney(left, info.currency)} remaining</span>
      </div>
      <Link to="/deposite" className="access-gate-btn is-primary w-full justify-center mt-3"><ArrowDownToLine className="w-4 h-4" />Fund account to activate</Link>
    </div>
  );
}

export function useLockedAction(feature) {
  const { data } = useAccess();
  const [open, setOpen] = useState(false);
  const s = data?.features?.[feature];
  const locked = !!(s && !s.ok);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const guard = (fn) => (...args) => (locked ? setOpen(true) : fn?.(...args));
  const prompt = open && locked ? createPortal(
    <div className="access-pop" role="dialog" aria-modal="true" onMouseDown={() => setOpen(false)}>
      <div onMouseDown={(e) => e.stopPropagation()} className="w-full max-w-[520px]">
        <DepositLock s={s} feature={feature} onClose={() => setOpen(false)} />
      </div>
    </div>
  , document.body) : null;
  return { locked, guard, prompt, info: s };
}
