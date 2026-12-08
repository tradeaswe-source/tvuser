// /wallet — All assets: cash, every coin, every stock and every market (forex, commodities,
// indices, bonds, ETFs, futures). What you hold comes first, then everything A–Z.
// Coins open their wallet sheet; stocks and markets open their own trading page.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, Eye, EyeOff, ArrowLeft, History, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useHidden, money, currencySymbol } from './shared';
import { usePortfolioSeries, useTween } from '../home/Dash';
import { AssetRow, AssetSheet, AnyAssetRow } from './AssetList';
import { useAllAssets, KIND_FILTERS } from './allAssets';
import { formatDate } from '../products/ui';
import { cryptoApi } from '../../api/products';

/** The balance card: total, 7-day move, how it splits, and the money actions. */
function BalanceCard({ data, items, hidden, toggleHidden }) {
  const navigate = useNavigate();
  const t = data?.totals;
  const cur = data?.currency || 'USD';
  const series = usePortfolioSeries(data, '1w');
  const total = useTween(t?.total ?? 0);
  const pts = series && !series.market ? series.points : null;
  const change = pts && pts[0][1] ? ((pts[pts.length - 1][1] - pts[0][1]) / pts[0][1]) * 100 : null;
  const markets = (items || []).filter((x) => x.held && x.kind !== 'crypto').reduce((sum, x) => sum + (x.value || 0), 0);
  const parts = [['Cash', t?.fiat || 0, '#fff'], ['Crypto', t?.crypto || 0, 'rgba(255,255,255,.6)'], ['Markets', markets, 'rgba(255,255,255,.3)']];
  const sum = parts.reduce((a, [, v]) => a + v, 0);
  const keys = [
    { label: 'Deposit', icon: ArrowDownToLine, to: '/deposite', solid: true },
    { label: 'Withdraw', icon: ArrowUpFromLine, to: '/withdraw' },
    ...(data?.convertEnabled !== false ? [{ label: 'Convert', icon: ArrowLeftRight, to: '/convert' }] : [])
  ];
  let line = null;
  if (pts?.length > 1) {
    const vals = pts.map((p) => p[1]); const lo = Math.min(...vals); const span = Math.max(...vals) - lo || 1;
    line = pts.map((p, i) => `${i ? 'L' : 'M'}${((i / (pts.length - 1)) * 200).toFixed(1)},${(76 - ((p[1] - lo) / span) * 64).toFixed(1)}`).join(' ');
  }
  const whole = Math.trunc(total).toLocaleString('en-US');
  const cents = Math.abs(total - Math.trunc(total)).toFixed(2).slice(1);

  return (
    <section className="wb-card">
      <span className="lg-card-shimmer" /><span className="lg-card-orb" />
      {line && <svg className="wb-line" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden><path d={line} fill="none" stroke="#fff" strokeWidth="1.6" vectorEffect="non-scaling-stroke" /></svg>}
      <div className="flex items-center justify-between gap-3">
        <p className="wb-label">Total balance · {cur}</p>
        <button type="button" onClick={toggleHidden} className="wb-mini" aria-label={hidden ? 'Show balances' : 'Hide balances'}>{hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
      </div>
      {!t ? <span className="mt-3 block h-12 w-56 rounded-xl bg-white/20 animate-pulse" /> : (
        <p className="wb-total" aria-live="polite">{hidden ? '••••••' : <><span className="cur">{currencySymbol(cur)}</span>{whole}<span className="dec">{cents}</span></>}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2 min-h-[22px]">
        {change != null && <span className="lg-pill is-light">{change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}{Math.abs(change).toFixed(2)}%<span className="opacity-70 font-medium">&nbsp;past 7 days</span></span>}
        <span className="lg-pill is-light">{(items || []).filter((x) => x.held).length} assets held</span>
      </div>
      <div className="wb-split" role="img" aria-label={parts.map(([k, v]) => `${k} ${sum ? ((v / sum) * 100).toFixed(0) : 0}%`).join(', ')}>
        {sum > 0 ? parts.filter(([, v]) => v > 0).map(([k, v, c]) => <span key={k} style={{ flexGrow: v, background: c }} />) : <span style={{ flexGrow: 1, background: 'rgba(255,255,255,.22)' }} />}
      </div>
      <div className="wb-legend">
        {parts.map(([k, v, c]) => (
          <div key={k}>
            <p><span className="w-2 h-2 rounded-full" style={{ background: c }} />{k}</p>
            <p>{!t ? '—' : hidden ? '••••' : money(v, cur)}</p>
          </div>
        ))}
      </div>
      <div className="wb-keys" style={{ '--n': keys.length }}>
        {keys.map((k) => <button key={k.label} type="button" onClick={() => navigate(k.to)} className={`wb-key ${k.solid ? 'is-solid' : ''}`}><k.icon className="w-4 h-4" />{k.label}</button>)}
      </div>
    </section>
  );
}

function RecentDeposits() {
  const [items, setItems] = useState(null);
  useEffect(() => { cryptoApi.deposits().then(setItems).catch(() => setItems([])); }, []);
  if (!items?.length) return null;
  const tone = { pending: 'text-amber-400', approved: 'text-emerald-400', rejected: 'text-red-400' };
  return (
    <section className="ui-card p-4 mt-4">
      <p className="text-sm font-semibold text-zinc-100 flex items-center gap-2 mb-2"><History className="w-4 h-4" />Crypto deposits</p>
      <ul className="divide-y divide-white/[.06]">
        {items.slice(0, 8).map((d) => (
          <li key={d._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
            <div className="min-w-0"><p className="text-zinc-100">{d.amount} {d.symbol}</p><p className="text-[11px] text-neutral-500 truncate">{formatDate(d.createdAt)}{d.note ? ` · ${d.note}` : ''}</p></div>
            <span className={`text-[11px] capitalize ${tone[d.status]}`}>{d.status === 'pending' ? 'Verifying' : d.status === 'approved' ? `Credited ${d.creditedAmount} ${d.symbol}` : 'Rejected'}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function WalletPage() {
  const navigate = useNavigate();
  const { items, wallets: data, error, reload } = useAllAssets();
  const [hidden, toggleHidden] = useHidden();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [open, setOpen] = useState(null);
  const cur = data?.currency || 'USD';
  const kinds = useMemo(() => KIND_FILTERS.filter(([k]) => k === 'all' || (items || []).some((x) => (k === 'held' ? x.held : x.kind === k))), [items]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items || []).filter((x) => (kind === 'all' || (kind === 'held' ? x.held : x.kind === kind))
      && (!s || `${x.name} ${x.symbol}`.toLowerCase().includes(s)));
  }, [items, q, kind]);
  const openItem = (x) => (x.kind === 'crypto' ? setOpen({ fiat: false, a: x.wallet }) : navigate(x.to));

  return (
    <div className="w-full max-w-[720px] mx-auto px-4 sm:px-5 py-4 pb-35 lg:pb-10 text-zinc-100">
      <div className="flex items-center gap-3 mb-4">
        <button type="button" onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center text-neutral-300 hover:text-zinc-100" aria-label="Back"><ArrowLeft className="w-4 h-4" /></button>
        <div className="flex-1"><h1 className="text-[22px] leading-tight">All assets</h1><p className="text-[11.5px] text-neutral-500 mt-0.5">Crypto, stocks, forex and every market, at live prices</p></div>
      </div>

      <BalanceCard data={data} items={items} hidden={hidden} toggleHidden={toggleHidden} />

      <section className="ui-card p-3 mt-4">
        <div className="flex items-center gap-2 px-1 pb-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search assets" className="w-full h-9 pl-8 pr-3 rounded-xl bg-white/5 border border-white/10 text-sm text-zinc-100 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-no-busy>
          {kinds.map(([k, label]) => (
            <button key={k} type="button" onClick={() => setKind(k)} className={`shrink-0 h-7 px-3 rounded-full text-[11px] font-semibold transition ${kind === k ? 'bg-zinc-100 text-neutral-900' : 'bg-white/[.05] border border-white/[.08] text-neutral-400 hover:text-zinc-100'}`}>{label}</button>
          ))}
        </div>
        {error && !data && <p className="text-xs text-red-400 px-2 py-4">{error} <button type="button" className="underline" onClick={reload}>Retry</button></p>}
        {!items ? <div className="space-y-2 p-1">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-14 rounded-2xl skeleton" />)}</div> : (
          <ul className="ui-stagger">
            {!q && (kind === 'all' || kind === 'held') && <AssetRow a={data.fiat} currency={cur} hidden={hidden} fiat onOpen={() => setOpen({ fiat: true, a: data.fiat })} />}
            {list.map((x) => <AnyAssetRow key={x.key} x={x} currency={cur} hidden={hidden} onOpen={() => openItem(x)} />)}
            {!list.length && <li className="text-xs text-neutral-500 text-center py-6">{q ? `No assets match “${q}”.` : 'Nothing here yet.'}</li>}
          </ul>
        )}
      </section>

      <RecentDeposits />
      {open && <AssetSheet a={open.a} fiat={open.fiat} currency={cur} convertEnabled={data?.convertEnabled !== false} onClose={() => setOpen(null)} />}
    </div>
  );
}
