// Account alerts as one compact deck of banners (idea from kinfovestment): the front banner
// is full size, the rest peek out underneath, so three alerts cost the height of one. Scrolling
// brings the next one forward; tapping a peeking banner brings it to the front.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ShieldCheck, Mail, Clock3, ArrowDownToLine } from 'lucide-react';
import { useWallets } from '../wallet/shared';
import { useUserAuth } from '../../context/UserAuthContext';

const PENDING = new Set(['pending', 'processing', 'in_review', 'review', 'awaiting']);

/** What needs the user's attention, most urgent first. `activity` is the recent ledger. */
export function useAccountAlerts(activity) {
  const { user } = useUserAuth();
  const { data } = useWallets();
  return useMemo(() => {
    const list = [];
    if (!user) return list;
    const v = user.verification || {};
    if (data && (data.totals.total || 0) <= 0) list.push({
      id: 'funds', tone: 'danger', icon: AlertTriangle, title: 'Insufficient funds',
      message: 'Deposit funds to your account to start trading and investing.', cta: 'Deposit', ctaIcon: ArrowDownToLine, to: '/deposite'
    });
    if (v.identityVerified !== true) list.push({
      id: 'kyc', tone: 'warning', icon: ShieldCheck, title: 'Verify your identity',
      message: 'Complete verification to unlock withdrawals and higher limits.', cta: 'Verify now', ctaIcon: ShieldCheck, to: '/welcome'
    });
    if (v.emailVerified === false) list.push({
      id: 'email', tone: 'warning', icon: Mail, title: 'Confirm your email',
      message: 'So we can reach you about deposits, withdrawals and security.', cta: 'Confirm', to: '/settings'
    });
    const pending = (activity || []).filter((t) => PENDING.has(String(t.status || '').toLowerCase()));
    if (pending.length) list.push({
      id: 'pending', tone: 'info', icon: Clock3, title: `${pending.length} ${pending.length === 1 ? 'transfer' : 'transfers'} in progress`,
      message: `${pending[0].label || 'A transfer'} is waiting to be confirmed.`, cta: 'View', to: '/transactionhistory'
    });
    return list;
  }, [user, data, activity]);
}

function Banner({ a, phase }) {
  const navigate = useNavigate();
  return (
    <div className="al-banner" data-tone={a.tone} data-phase={phase}>
      <span className="al-icon"><a.icon className="w-5 h-5" strokeWidth={2} /></span>
      <span className="flex-1 min-w-0">
        <span className="block text-[13px] sm:text-[14px] font-bold text-zinc-100 truncate">{a.title}</span>
        <span className="block text-[11.5px] sm:text-[12.5px] text-neutral-400 line-clamp-2">{a.message}</span>
      </span>
      {a.cta && (
        <button type="button" onClick={(e) => { e.stopPropagation(); navigate(a.to); }} className="al-btn">
          {a.ctaIcon && <a.ctaIcon className="w-3.5 h-3.5" />}{a.cta}
        </button>
      )}
    </div>
  );
}

/** The deck. Renders nothing when there is nothing to say. */
export function AlertStack({ alerts }) {
  const [front, setFront] = useState(0);
  const n = alerts.length;
  useEffect(() => {
    if (n < 2) return undefined;
    let raf = null;
    const update = () => { raf = null; setFront(Math.min(n - 1, Math.floor(window.scrollY / 140))); };
    const onScroll = () => { if (raf === null) raf = requestAnimationFrame(update); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, [n]);
  if (!n) return null;
  const f = Math.min(front, n - 1);
  const backs = alerts.map((_, i) => i).filter((i) => i !== f);
  return (
    <div className={`al-stack ${n > 1 ? 'has-backs' : ''}`} style={{ '--backs': Math.min(2, n - 1) }} role="region" aria-label="Account alerts">
      {alerts.map((a, i) => {
        const isFront = i === f;
        const rank = isFront ? 0 : backs.indexOf(i) + 1;
        return (
          <div key={a.id} className={`al-layer ${isFront ? 'is-front' : 'is-back'}`} aria-hidden={!isFront}
            style={{ '--rank': rank, zIndex: isFront ? n + 1 : n - rank, opacity: rank > 2 ? 0 : undefined }}
            onClick={() => { if (!isFront) setFront(i); }}>
            <Banner a={a} phase={i % 2 ? 'b' : undefined} />
          </div>
        );
      })}
    </div>
  );
}
