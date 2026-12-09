// Lock screens for features the admin gates in Site Settings → Access rules:
//   <AccessGate feature="trading|copyTrading|mining">  — unlocks after a set deposit (or balance)
//   <AccessGate feature="withdrawal">                   — needs an approved identity verification
// The server enforces the same rules; this only explains them before the user tries.
// If the rules can't be loaded the page is shown as normal.
import { useEffect, useState } from "react";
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
    <div className="flex-1 flex items-center justify-center px-4 py-10 lg:py-16">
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
        <Link to="/dashboard" className="access-gate-btn"><LayoutDashboard className="w-4 h-4" />Dashboard</Link>
      </div>
    </GateShell>
  );
}
