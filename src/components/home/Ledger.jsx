// Dashboard, "ledger" edition. Design rules (Mercury, Stripe, Robinhood and Wise for the data;
// kinfovestment for the hero, the glowing total card and the phone carousel):
//   · the balance is the loudest thing on the page; everything else is quieter
//   · data reads in tables with right-aligned tabular figures, not decorated cards
//   · green / red only ever mean gain / loss, and always come with ▲ / ▼
//   · the accent is spent on one thing: the primary action (and the portfolio line)
//   · what needs you (verification, money in flight) is surfaced, not buried
// Every value is live: wallets, holdings, Binance prices and history, and the account ledger.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye, EyeOff, ChevronDown, ChevronRight, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight,
  CandlestickChart, MoreHorizontal, Clock3, LayoutGrid, Rows3,
  ArrowDownLeft, ArrowUpRight, ArrowDownRight, ChevronLeft, CalendarDays, Banknote, Bitcoin, LineChart
} from 'lucide-react';
import { useWallets, useHidden, money, currencySymbol, price, CoinIcon, CurrencySheet } from '../wallet/shared';
import { useAllAssets, priceText } from '../wallet/allAssets';
import { cryptoApi } from '../../api/products';
import { useUserAuth } from '../../context/UserAuthContext';
import QuickActionsSheet from './QuickActionsSheet';
import { usePortfolioSeries, useSparklines, useMarkets, useTween, Flash, Sparkline, STABLE, openCoin, buzz } from './Dash';

/* ================================ small parts ================================ */

const RANGES = [['1d', '1D'], ['1w', '1W'], ['1m', '1M'], ['1y', '1Y']];
const RANGE_WORDS = { '1d': 'today', '1w': 'this week', '1m': 'this month', '1y': 'this year' };
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

/** ▲ +$12.40 (+0.81%): direction glyph + colour, never colour alone. */
export function Delta({ value, pct, cur, hidden, className = '' }) {
  if (value == null && pct == null) return <span className={`text-neutral-500 ${className}`}>—</span>;
  const v = value ?? pct;
  const up = v >= 0;
  return (
    <span className={`inline-flex items-baseline gap-1 tabular-nums ${up ? 'lg-up' : 'lg-down'} ${className}`}>
      <span className="text-[.75em] leading-none" aria-hidden>{up ? '▲' : '▼'}</span>
      {value != null && <span>{hidden ? '••••' : `${up ? '+' : '−'}${money(Math.abs(value), cur)}`}</span>}
      {pct != null && <span className={value != null ? 'opacity-80' : ''}>{value != null ? '(' : ''}{up ? '+' : '−'}{Math.abs(pct).toFixed(2)}%{value != null ? ')' : ''}</span>}
      <span className="sr-only">{up ? 'up' : 'down'}</span>
    </span>
  );
}

function SheetHead({ title, meta, action, to, onAction }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <p className="lg-title">{title}{meta != null && <span className="lg-meta">{meta}</span>}</p>
      {action && (to
        ? <Link to={to} className="lg-link">{action}<ChevronRight className="w-3.5 h-3.5" /></Link>
        : <button type="button" onClick={onAction} className="lg-link">{action}<ChevronRight className="w-3.5 h-3.5" /></button>)}
    </div>
  );
}

function Segmented({ items, value, onChange, label }) {
  return (
    <div className="lg-seg" role="tablist" aria-label={label}>
      {items.map(([k, t]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} data-no-busy onClick={() => onChange(k)} className={value === k ? 'is-on' : ''}>{t}</button>
      ))}
    </div>
  );
}

/* ================================ the chart ================================ */

/** Rounded, human tick values ("1.2K", "1.25K") for the y axis. */
function niceTicks(lo, hi, count = 4) {
  const span = hi - lo || Math.abs(hi) || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
  const start = Math.floor(lo / step) * step;
  const out = [];
  for (let v = start; v <= hi + step * 0.5; v += step) out.push(+v.toFixed(10));
  return out;
}

/**
 * Line chart with a real axis, date labels and a crosshair you can scrub. `lines` share the
 * x axis: [{ id, label, points: [[t, v]], color, dashed }]. The first line gets a soft area.
 */
function LedgerChart({ lines, height = 260, fmtY, fmtTip, fmtX, onScrub, dim, masked }) {
  const wrap = useRef(null);
  const [w, setW] = useState(0);
  const [idx, setIdx] = useState(null);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const RIGHT = 58; const TOP = 14; const BOTTOM = 28;
  const data = useMemo(() => {
    const valid = (lines || []).filter((l) => l.points?.length > 1);
    if (!valid.length) return null;
    const n = Math.min(...valid.map((l) => l.points.length));
    const step = Math.max(1, Math.ceil(n / 160));
    const keep = [];
    for (let i = 0; i < n; i += step) keep.push(i);
    if (keep[keep.length - 1] !== n - 1) keep.push(n - 1);
    return valid.map((l) => { const tail = l.points.slice(-n); return { ...l, pts: keep.map((i) => tail[i]) }; });
  }, [lines]);

  const geo = useMemo(() => {
    if (!w || !data) return null;
    const vals = data.flatMap((l) => l.pts.map((p) => p[1]));
    let lo = Math.min(...vals); let hi = Math.max(...vals);
    if (hi - lo < Math.abs(hi) * 0.0005) { lo -= Math.abs(hi) * 0.002 + 1; hi += Math.abs(hi) * 0.002 + 1; }
    const ticks = niceTicks(lo, hi);
    lo = Math.min(lo, ticks[0]); hi = Math.max(hi, ticks[ticks.length - 1]);
    const plotW = Math.max(10, w - RIGHT);
    const len = data[0].pts.length;
    const x = (i) => (i / (len - 1)) * plotW;
    const y = (v) => TOP + (1 - (v - lo) / (hi - lo || 1)) * (height - TOP - BOTTOM);
    const paths = data.map((l) => l.pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' '));
    const xTicks = [0, Math.round((len - 1) / 3), Math.round(((len - 1) * 2) / 3), len - 1];
    return { x, y, ticks, paths, plotW, len, xTicks, area: `${paths[0]} L${plotW},${height - BOTTOM} L0,${height - BOTTOM} Z` };
  }, [data, w, height]);

  const pick = (clientX) => {
    if (!geo || !wrap.current) return;
    const r = wrap.current.getBoundingClientRect();
    const i = Math.max(0, Math.min(geo.len - 1, Math.round(((clientX - r.left) / geo.plotW) * (geo.len - 1))));
    if (i === idx) return;
    if (i % 4 === 0) buzz();
    setIdx(i);
    onScrub?.(data.map((l) => l.pts[i]));
  };
  const end = () => { setIdx(null); onScrub?.(null); };
  const tipLeft = geo && idx != null ? Math.min(Math.max(geo.x(idx) - 80, 0), geo.plotW - 160) : 0;

  return (
    <div ref={wrap} className="relative w-full select-none touch-pan-y" style={{ height }}
      onPointerDown={(e) => pick(e.clientX)} onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && pick(e.clientX)}
      onPointerLeave={end} onPointerUp={(e) => e.pointerType !== 'mouse' && end()} onPointerCancel={end}>
      {!geo ? <div className="absolute inset-x-0 top-4 rounded-[12px] skeleton opacity-50" style={{ bottom: BOTTOM }} /> : (
        <svg width={w} height={height} className={`block overflow-visible transition-opacity duration-300 ${dim ? 'opacity-35' : ''}`} role="img" aria-label="Portfolio chart">
          <defs>
            <linearGradient id="lg-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={data[0].color} stopOpacity={masked ? 0.05 : 0.16} />
              <stop offset="1" stopColor={data[0].color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {geo.ticks.map((t) => (
            <g key={t}>
              <line x1="0" x2={geo.plotW} y1={geo.y(t)} y2={geo.y(t)} className="lg-grid" />
              <text x={geo.plotW + 10} y={geo.y(t)} dy="0.35em" className="lg-axis">{masked ? '••' : fmtY(t)}</text>
            </g>
          ))}
          {geo.xTicks.map((i, k) => (
            <text key={k} x={geo.x(i)} y={height - 8} textAnchor={k === 0 ? 'start' : k === 3 ? 'end' : 'middle'} className="lg-axis">{fmtX(data[0].pts[i][0])}</text>
          ))}
          <path d={geo.area} fill="url(#lg-area)" className="dash-fade" />
          {data.map((l, k) => (
            <path key={`${l.id}${geo.paths[k].length}`} d={geo.paths[k]} fill="none" stroke={l.color} strokeWidth={k ? 1.4 : 2}
              strokeDasharray={l.dashed ? '4 4' : undefined} strokeLinejoin="round" strokeLinecap="round"
              pathLength={l.dashed ? undefined : 1} className={l.dashed ? 'dash-fade' : 'dash-draw'} />
          ))}
          {idx != null ? (
            <g>
              <line x1={geo.x(idx)} x2={geo.x(idx)} y1={TOP - 6} y2={height - BOTTOM} className="lg-cross" />
              {data.map((l) => (
                <circle key={l.id} cx={geo.x(idx)} cy={geo.y(l.pts[idx][1])} r="4" fill={l.color} stroke="var(--dash-panel)" strokeWidth="2" />
              ))}
            </g>
          ) : (
            <circle cx={geo.x(geo.len - 1)} cy={geo.y(data[0].pts[geo.len - 1][1])} r="3.5" fill={data[0].color} className="dash-pulse" />
          )}
        </svg>
      )}
      {geo && idx != null && (
        <div className="lg-tip" style={{ left: tipLeft }}>
          <p className="text-[10.5px] text-neutral-500 mb-1">{fmtTip.date(data[0].pts[idx][0])}</p>
          {data.map((l) => (
            <p key={l.id} className="flex items-center gap-2 text-[12px]">
              <span className="w-2.5 h-[2px] rounded" style={{ background: l.color }} />
              <span className="text-neutral-400 flex-1">{l.label}</span>
              <span className="font-semibold text-zinc-100 tabular-nums">{masked ? '••••' : fmtTip.value(l.pts[idx][1])}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

const benchCache = {};
function useBenchmark(range, on) {
  const [d, setD] = useState(benchCache[range] || null);
  useEffect(() => {
    if (!on) return undefined;
    if (benchCache[range]) { setD(benchCache[range]); return undefined; }
    let alive = true;
    cryptoApi.history(['BTC'], range).then((r) => { benchCache[range] = r?.series?.BTC || null; if (alive) setD(benchCache[range]); }).catch(() => {});
    return () => { alive = false; };
  }, [range, on]);
  return on ? d : null;
}

const fmtXFor = (range) => (t) => new Date(t).toLocaleString('en-US', range === '1d'
  ? { hour: 'numeric', minute: '2-digit' } : range === '1y' ? { month: 'short', year: '2-digit' } : { month: 'short', day: 'numeric' });
const fmtTipDate = (range) => (t) => new Date(t).toLocaleString('en-US', range === '1d'
  ? { weekday: 'short', hour: 'numeric', minute: '2-digit' } : { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

/* ================================ welcome hero ================================ */

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  return now;
}

// A rising run of candles drawn once, faded in from the right edge of the hero.
const CANDLES = Array.from({ length: 24 }, (_, i) => {
  const mid = 158 - i * 5.1 + Math.sin(i * 1.7) * 9;
  const body = 9 + Math.abs(Math.cos(i * 1.3)) * 15;
  return { x: 12 + i * 19, mid, body, up: Math.sin(i * 2.3) > -0.35, wick: body + 10 + (i % 3) * 5 };
});
function HeroArt() {
  const trend = CANDLES.map((c, i) => `${i ? 'L' : 'M'}${c.x},${(c.mid - 4).toFixed(1)}`).join(' ');
  return (
    <svg className="lg-hero-art" viewBox="0 0 470 220" preserveAspectRatio="xMaxYMid slice" aria-hidden>
      {[40, 80, 120, 160, 200].map((y) => <line key={y} x1="0" x2="470" y1={y} y2={y} className="lg-hero-grid" />)}
      {CANDLES.map((c) => (
        <g key={c.x} className={c.up ? 'is-up' : 'is-down'}>
          <line x1={c.x} x2={c.x} y1={c.mid - c.wick / 2} y2={c.mid + c.wick / 2} />
          <rect x={c.x - 4.5} y={c.mid - c.body / 2} width="9" height={c.body} rx="2" />
        </g>
      ))}
      <path d={trend} className="lg-hero-trend" />
    </svg>
  );
}

function moneyActions(data, onMore) {
  return [
    { label: 'Deposit', icon: ArrowDownToLine, to: '/deposite', primary: true },
    { label: 'Withdraw', icon: ArrowUpFromLine, to: '/withdraw' },
    ...(data?.convertEnabled !== false ? [{ label: 'Convert', icon: ArrowLeftRight, to: '/convert' }] : []),
    { label: 'Trade', icon: CandlestickChart, to: '/trademain' },
    { label: 'More', icon: MoreHorizontal, onClick: onMore }
  ];
}

/** Greeting with a live clock, the money actions, and a chart drawing fading in from the right. */
export function Welcome({ desktop }) {
  const navigate = useNavigate();
  const { user } = useUserAuth();
  const { data } = useWallets();
  const [hidden, toggleHidden] = useHidden();
  const [more, setMore] = useState(false);
  const now = useClock();
  const h = now.getHours();
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const first = user?.firstName || user?.name?.split(' ')[0] || '';
  const actions = moneyActions(data, () => setMore(true));

  return (
    <section className={`lg-welcome ${desktop ? 'is-desk' : ''}`}>
      <HeroArt />
      <span className="lg-welcome-glow" aria-hidden />
      {desktop && (
        <button type="button" onClick={toggleHidden} className="lg-welcome-hide">
          {hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}{hidden ? 'Show balances' : 'Hide balances'}
        </button>
      )}
      <div className="relative max-w-[560px]">
        <p className="lg-welcome-meta">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" />{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          <span className="inline-flex items-center gap-1.5 tabular-nums"><Clock3 className="w-3.5 h-3.5" />{now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: desktop ? '2-digit' : undefined })}</span>
        </p>
        <h2 className="lg-welcome-title">{greet}{first && <>, <em>{first}</em></>}</h2>
        {desktop && (
          <div className="flex flex-wrap items-center gap-2 mt-5">
            {actions.map((a) => (
              <button key={a.label} type="button" onClick={a.onClick || (() => navigate(a.to))} className={`lg-btn ${a.primary ? 'is-primary' : ''}`} aria-label={a.label} title={a.label}>
                <a.icon className="w-4 h-4" strokeWidth={2} />{a.label !== 'More' && <span>{a.label}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
      {more && <QuickActionsSheet onClose={() => setMore(false)} />}
    </section>
  );
}

/** Phone row of round money keys, under the balance cards. */
export function MoneyKeys() {
  const navigate = useNavigate();
  const { data } = useWallets();
  const [more, setMore] = useState(false);
  return (
    <nav className="lg-acts px-1" aria-label="Money actions">
      {moneyActions(data, () => setMore(true)).map((a) => (
        <button key={a.label} type="button" onClick={a.onClick || (() => navigate(a.to))} className={`lg-act ${a.primary ? 'is-primary' : ''}`}>
          <span className="lg-act-ico"><a.icon className="w-[18px] h-[18px]" strokeWidth={2} /></span>
          <span className="text-[11px] font-semibold">{a.label}</span>
        </button>
      ))}
      {more && <QuickActionsSheet onClose={() => setMore(false)} />}
    </nav>
  );
}

/* ================================ balance cards ================================ */

/** Tiny corner line drawn from real points; a gentle flat line when there's no history. */
function MiniLine({ points, color, className = '' }) {
  const W = 96; const H = 34;
  let d = `M0,${H * 0.62} C${W * 0.3},${H * 0.55} ${W * 0.6},${H * 0.7} ${W},${H * 0.6}`;
  if (points?.length > 1) {
    const step = Math.max(1, Math.floor(points.length / 32));
    const p = points.filter((_, i) => i % step === 0);
    const vals = p.map((x) => x[1]);
    const lo = Math.min(...vals); const hi = Math.max(...vals); const span = hi - lo || 1;
    d = p.map((x, i) => `${i ? 'L' : 'M'}${((i / (p.length - 1)) * W).toFixed(1)},${(H - 3 - ((x[1] - lo) / span) * (H - 6)).toFixed(1)}`).join(' ');
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden>
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" pathLength="1" className="lg-spark-draw" />
    </svg>
  );
}

function Pill({ tone = 'up', children, onClick }) {
  const Tag = onClick ? 'button' : 'span';
  return <Tag type={onClick ? 'button' : undefined} onClick={onClick} className={`lg-pill is-${tone}`}>{children}</Tag>;
}

function BalanceCard({ c, hidden, cur, onCurrency, onToggleHidden }) {
  const navigate = useNavigate();
  const up = (c.change ?? 0) >= 0;
  const big = c.primary;
  return (
    <div className={`lg-card ${c.primary ? 'is-primary' : ''}`} onClick={c.to ? () => navigate(c.to) : undefined} role={c.to ? 'link' : undefined}>
      {c.primary && <><span className="lg-card-shimmer" /><span className="lg-card-orb" /></>}
      <MiniLine points={c.spark} color={c.primary ? 'rgba(255,255,255,.85)' : c.change != null && !up ? 'var(--dash-down)' : c.change != null ? 'var(--dash-up)' : 'var(--color-blue-400)'} className="lg-card-spark" />
      <div className="relative flex items-center justify-between gap-2">
        <p className="lg-card-label">{c.label}</p>
        {c.primary ? (
          <span className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={onToggleHidden} className="lg-card-mini" aria-label={hidden ? 'Show balances' : 'Hide balances'}>{hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
            <button type="button" onClick={onCurrency} className="lg-card-mini !w-auto px-2 text-[10.5px] font-bold tracking-wider">{cur}<ChevronDown className="w-3 h-3 ml-0.5" /></button>
          </span>
        ) : <span className="lg-card-ico"><c.icon className="w-[15px] h-[15px]" strokeWidth={2} /></span>}
      </div>
      {c.value == null ? <span className="relative mt-4 block h-8 w-32 rounded-lg skeleton" /> : (
        <p className={`lg-card-value ${big ? 'is-big' : ''}`}>
          {hidden && c.money ? '••••••' : c.money ? <MoneyFigure value={c.value} cur={cur} /> : c.value}
        </p>
      )}
      <div className="relative mt-2.5 flex flex-wrap items-center gap-1.5 min-h-[24px]">
        {c.change != null && (
          <Pill tone={c.primary ? 'light' : up ? 'up' : 'down'}>
            {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}{Math.abs(c.change).toFixed(2)}%<span className="opacity-70 font-medium">&nbsp;7d</span>
          </Pill>
        )}
        {c.note && <Pill tone={c.primary ? 'light' : 'muted'}>{c.note}</Pill>}
      </div>
    </div>
  );
}

/** $12,480 with the cents set smaller. */
function MoneyFigure({ value, cur }) {
  const whole = Math.trunc(value).toLocaleString('en-US');
  const cents = Math.abs(value - Math.trunc(value)).toFixed(2).slice(1);
  return <><span className="cur">{currencySymbol(cur)}</span>{whole}<span className="dec">{cents}</span></>;
}

/** Phones: swipe between the cards in 3D; the total is home and the deck drifts back to it. */
function Carousel({ cards, render }) {
  const [active, setActive] = useState(0);
  const touch = useRef(null);
  const n = cards.length;
  useEffect(() => {
    if (active === 0) return undefined;
    const id = setTimeout(() => setActive(0), 6000);
    return () => clearTimeout(id);
  }, [active]);
  const go = (dir) => { buzz(); setActive((a) => (a + dir + n) % n); };
  return (
    <div className="lg-carousel" onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (touch.current == null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 32) go(dx < 0 ? 1 : -1); }}>
      <div className="lg-carousel-stage">
        {cards.map((c, i) => {
          let off = i - active;
          if (off > n / 2) off -= n;
          if (off < -n / 2) off += n;
          const abs = Math.abs(off);
          return (
            <div key={c.k} className="lg-carousel-card" aria-hidden={off !== 0}
              style={{ transform: `translateX(-50%) translate3d(${off * 86}%, 0, ${-abs * 140}px) rotateY(${off * -26}deg) scale(${off ? 0.86 : 1})`, opacity: abs > 1 ? 0 : 1 - abs * 0.62, zIndex: 10 - abs, pointerEvents: off ? 'none' : 'auto' }}>
              {render(c, off === 0)}
            </div>
          );
        })}
        <button type="button" onClick={() => go(-1)} aria-label="Previous card" className="lg-carousel-arrow is-left"><ChevronLeft className="w-4 h-4" /></button>
        <button type="button" onClick={() => go(1)} aria-label="Next card" className="lg-carousel-arrow is-right"><ChevronRight className="w-4 h-4" /></button>
      </div>
      <div className="flex justify-center gap-1.5 mt-3">
        {cards.map((c, i) => <button key={c.k} type="button" aria-label={c.label} onClick={() => setActive(i)} className={`lg-dot-nav ${i === active ? 'is-on' : ''}`} />)}
      </div>
    </div>
  );
}

/** Total balance (the hero card) plus where it sits: cash, crypto, stocks & markets. */
export function BalanceDeck({ desktop }) {
  const { data, reload } = useWallets();
  const { items } = useAllAssets();
  const [hidden, toggleHidden] = useHidden();
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const series = usePortfolioSeries(data, '1w');
  const cur = data?.currency || 'USD';
  const total = useTween(data?.totals.total ?? 0);
  const pts = series && !series.market ? series.points : null;
  const change = pts && pts[0][1] ? ((pts[pts.length - 1][1] - pts[0][1]) / pts[0][1]) * 100 : null;
  const held = (items || []).filter((x) => x.held);
  const invested = held.filter((x) => x.kind !== 'crypto').reduce((s, x) => s + (x.value || 0), 0);
  const coins = (data?.assets || []).filter((a) => a.balance > 0).length;

  const cards = [
    { k: 'total', label: 'Total balance', primary: true, money: true, value: data ? total : null, change, spark: pts },
    { k: 'cash', label: 'Cash', icon: Banknote, money: true, value: data?.totals.fiat ?? null, note: 'Ready to invest', to: '/wallet' },
    { k: 'crypto', label: 'Crypto', icon: Bitcoin, money: true, value: data?.totals.crypto ?? null, change: coins ? change : null, spark: coins ? pts : null, note: `${coins} ${coins === 1 ? 'coin' : 'coins'}`, to: '/wallet' },
    { k: 'markets', label: 'Stocks & markets', icon: LineChart, money: true, value: items ? invested : null, note: `${held.filter((x) => x.kind !== 'crypto').length} positions`, to: '/assets' }
  ];
  const render = (c) => (
    <BalanceCard c={c} hidden={hidden} cur={cur} onToggleHidden={toggleHidden} onCurrency={() => setCurrencyOpen(true)} />
  );

  return (
    <>
      {desktop ? <div className="lg-deck">{cards.map((c) => <div key={c.k}>{render(c, true)}</div>)}</div> : <Carousel cards={cards} render={render} />}
      {currencyOpen && <CurrencySheet current={cur} onClose={() => setCurrencyOpen(false)} onChanged={() => reload()} />}
    </>
  );
}

/* ================================ performance ================================ */

/** The chart, in a glowing card: range, Bitcoin comparison, scrubbing, and the move as a big number. */
export function Performance({ desktop }) {
  const { data } = useWallets();
  const [hidden] = useHidden();
  const [range, setRange] = useState(() => { try { return localStorage.getItem('dash:range') || '1w'; } catch { return '1w'; } });
  const [compare, setCompare] = useState(false);
  const [scrub, setScrub] = useState(null);
  const series = usePortfolioSeries(data, range);
  const bench = useBenchmark(range, compare && !series?.market);
  const cur = data?.currency || 'USD';
  const pickRange = (r) => { buzz(); setRange(r); try { localStorage.setItem('dash:range', r); } catch { /* */ } };

  const first = series?.points?.[0]?.[1];
  const last = series?.points?.[series.points.length - 1]?.[1];
  const change = first != null && last != null ? last - first : null;
  const changePct = change != null && first ? (change / first) * 100 : null;

  const lines = useMemo(() => {
    if (!series?.points) return null;
    const accent = 'var(--color-blue-500)';
    if (!compare || series.market || !bench?.length) return [{ id: 'p', label: series.market ? 'Bitcoin' : 'Portfolio', points: series.points, color: accent }];
    const n = Math.min(series.points.length, bench.length);
    const toPct = (pts) => { const t = pts.slice(-n); const b = t[0][1]; return t.map(([ts, v]) => [ts, b ? ((v - b) / b) * 100 : 0]); };
    return [
      { id: 'p', label: 'Portfolio', points: toPct(series.points), color: accent },
      { id: 'b', label: 'Bitcoin', points: toPct(bench), color: 'var(--fg-3)', dashed: true }
    ];
  }, [series, bench, compare]);
  const pctMode = lines?.length === 2;
  const benchPct = pctMode ? lines[1].points[lines[1].points.length - 1][1] : null;
  const fmtMoneyAxis = (v) => `${currencySymbol(cur).length <= 2 ? currencySymbol(cur) : ''}${compact.format(v)}`;
  const fmtPct = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0)}%`;
  const up = (changePct ?? 0) >= 0;
  const masked = hidden && !series?.market;

  return (
    <section className={`lg-sheet lg-glow ${desktop ? 'p-6' : 'p-4'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="lg-title">{series?.market ? 'Bitcoin' : 'Performance'}<span className="lg-meta inline-flex items-center gap-1.5"><span className="dash-live" />live</span></p>
        <div className="flex items-center gap-2">
          {!series?.market && (
            <button type="button" data-no-busy onClick={() => setCompare((v) => !v)} aria-pressed={compare} className={`lg-toggle ${compare ? 'is-on' : ''}`}>
              <span className="lg-toggle-line" />vs BTC
            </button>
          )}
          <Segmented items={RANGES} value={range} onChange={pickRange} label="Chart range" />
        </div>
      </div>
      <div className="mt-5">
        <LedgerChart lines={lines} height={desktop ? 250 : 190} masked={masked} dim={series?.loading} onScrub={setScrub}
          fmtY={pctMode ? fmtPct : fmtMoneyAxis} fmtX={fmtXFor(range)}
          fmtTip={{ date: fmtTipDate(range), value: pctMode ? fmtPct : (v) => money(v, cur) }} />
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-[12px] text-neutral-500">{series?.market ? `Bitcoin ${RANGE_WORDS[range]}` : `Your portfolio ${RANGE_WORDS[range]}`}</p>
          <p className="mt-1 flex items-center gap-2">
            <span className={`lg-big-pct ${desktop ? '' : 'is-sm'}`}>{changePct == null ? '—' : `${up ? '+' : '−'}${Math.abs(changePct).toFixed(2)}%`}</span>
            {changePct != null && <span className={`lg-big-arrow ${up ? 'is-up' : 'is-down'}`}>{up ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownRight className="w-5 h-5" />}</span>}
          </p>
        </div>
        <p className="text-[12.5px] text-neutral-500 text-right">
          {scrub ? <span className="text-neutral-300">{fmtTipDate(range)(scrub[0][0])} · {pctMode ? fmtPct(scrub[0][1]) : masked ? '••••' : money(scrub[0][1], cur)}</span>
            : series?.market ? 'Shown until you hold crypto'
              : change != null ? <><Delta value={change} cur={cur} hidden={hidden} className="font-semibold" /> {benchPct != null && <span className="ml-1">· BTC <Delta pct={benchPct} /></span>}</> : null}
        </p>
      </div>
    </section>
  );
}

/* ================================ holdings ================================ */

const KIND = { crypto: 'Crypto', stock: 'Stock', forex: 'Forex', commodities: 'Commodity', indices: 'Index', bonds: 'Bond', etfs: 'ETF', futures: 'Future' };
const ALLOC_COLORS = ['var(--color-blue-500)', 'var(--color-blue-300)', 'var(--color-blue-700)', 'var(--fg-3)', 'var(--fg-4)', 'var(--line-strong)'];

/** What you own, as a table: price, 24h move, 7-day trend, quantity, value and weight. */
export function Holdings({ desktop, limit = 7 }) {
  const navigate = useNavigate();
  const { items, wallets: data } = useAllAssets();
  const markets = useMarkets();
  const [hidden] = useHidden();
  const cur = data?.currency || 'USD';
  const total = (data?.totals.fiat || 0) + (items || []).filter((x) => x.held).reduce((s, x) => s + (x.value || 0), 0);

  const rows = useMemo(() => {
    if (!data || !items) return null;
    const out = [{ key: 'fiat', fiat: true, name: data.fiat?.name || cur, symbol: cur, value: data.totals.fiat, amount: money(data.totals.fiat, cur) }];
    items.filter((x) => x.held).slice(0, limit - 1).forEach((x) => out.push(x));
    return out;
  }, [data, items, limit, cur]);
  // Fewer than three things held: suggest the biggest markets to start with.
  const starters = useMemo(() => {
    if (!rows || rows.length >= 3) return [];
    return (markets?.markets || []).filter((a) => !STABLE.has(a.symbol)).slice(0, 4);
  }, [rows, markets]);
  const lines = useSparklines([...(rows || []).filter((r) => r.kind === 'crypto').map((r) => r.symbol), ...starters.map((s) => s.symbol)]);
  const heldCount = (items || []).filter((x) => x.held).length;

  const open = (r) => (r.fiat ? navigate('/wallet') : navigate(r.to));
  const cols = desktop ? 'lg-cols-desk' : 'lg-cols-mob';

  return (
    <section className="lg-sheet px-5 pt-5 pb-3">
      <SheetHead title="Holdings" meta={rows ? heldCount + 1 : null} action="All assets" to="/wallet" />
      {desktop && (
        <div className={`lg-tr lg-th ${cols} mt-4`}>
          <span>Asset</span><span className="text-right">Price</span><span className="text-right">24h</span><span className="text-center">7d</span>
          <span className="text-right">Holding</span><span className="text-right">Value</span><span className="text-right">Weight</span>
        </div>
      )}
      {!rows ? <div className="space-y-2 py-3">{[0, 1, 2].map((i) => <div key={i} className="h-12 rounded-[10px] skeleton" />)}</div> : (
        <ul className={desktop ? '' : 'mt-2'}>
          {rows.map((r) => {
            const weight = total > 0 ? ((r.value || 0) / total) * 100 : 0;
            return (
              <li key={r.key}>
                <button type="button" onClick={() => open(r)} className={`lg-tr lg-row ${cols} w-full text-left`}>
                  <span className="flex items-center gap-3 min-w-0">
                    <CoinIcon symbol={r.fiat ? cur : r.symbol.replace(/[^A-Z0-9]/gi, '') || r.symbol} icon={r.icon} fiat={r.fiat} size={32} />
                    <span className="min-w-0">
                      <span className="block text-[13.5px] font-semibold text-zinc-100 truncate">{r.fiat ? 'Cash' : r.name}</span>
                      <span className="block text-[11px] text-neutral-500 truncate">{r.fiat ? `${cur} · available` : `${KIND[r.kind] || 'Market'} · ${r.symbol}`}</span>
                    </span>
                  </span>
                  {desktop && <span className="text-right text-[13px] text-neutral-300 tabular-nums">{r.fiat ? '—' : priceText(r, money)}</span>}
                  {desktop && <span className="text-right text-[12.5px]">{r.fiat || r.change == null ? <span className="text-neutral-500">—</span> : <Delta pct={r.change} />}</span>}
                  {desktop && <span className="flex justify-center">{r.kind === 'crypto' ? <Sparkline points={lines[r.symbol]} width={64} height={22} /> : <span className="text-neutral-600">—</span>}</span>}
                  {desktop && <span className="text-right text-[12.5px] text-neutral-400 tabular-nums truncate">{hidden ? '••••' : r.fiat ? '—' : r.amount}</span>}
                  <span className="text-right">
                    <Flash value={hidden ? null : r.value} className="block text-[13.5px] font-semibold text-zinc-100 tabular-nums">{hidden ? '••••' : money(r.value || 0, cur)}</Flash>
                    {!desktop && <span className="block text-[11px] tabular-nums">{r.fiat || r.change == null ? <span className="text-neutral-500">{weight.toFixed(1)}%</span> : <Delta pct={r.change} />}</span>}
                  </span>
                  {desktop && (
                    <span className="flex items-center justify-end gap-2">
                      <span className="lg-weight"><span style={{ width: `${Math.max(weight, weight > 0 ? 2 : 0)}%` }} /></span>
                      <span className="w-11 text-right text-[12px] text-neutral-400 tabular-nums">{weight.toFixed(1)}%</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {starters.length > 0 && (
        <>
          <p className="lg-label mt-5 mb-1 px-1">Popular to start with</p>
          <ul>
            {starters.map((a) => (
              <li key={a.symbol}>
                <button type="button" onClick={() => openCoin(navigate, a)} className={`lg-tr lg-row ${cols} w-full text-left`}>
                  <span className="flex items-center gap-3 min-w-0">
                    <CoinIcon symbol={a.symbol} icon={a.icon} size={32} />
                    <span className="min-w-0"><span className="block text-[13.5px] font-semibold text-zinc-100 truncate">{a.name}</span><span className="block text-[11px] text-neutral-500">Crypto · {a.symbol}</span></span>
                  </span>
                  {desktop && <span className="text-right text-[13px] text-neutral-300 tabular-nums">{price(a.price, markets?.currency || cur)}</span>}
                  {desktop && <span className="text-right text-[12.5px]"><Delta pct={a.change24h} /></span>}
                  {desktop && <span className="flex justify-center"><Sparkline points={lines[a.symbol]} width={64} height={22} /></span>}
                  {desktop && <span className="text-right text-[12.5px] text-neutral-600">—</span>}
                  <span className="text-right">
                    {desktop ? <span className="lg-buy">Buy</span> : (
                      <><span className="block text-[13px] font-semibold text-zinc-100 tabular-nums">{price(a.price, markets?.currency || cur)}</span><span className="block text-[11px]"><Delta pct={a.change24h} /></span></>
                    )}
                  </span>
                  {desktop && <span />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/* ================================ allocation ================================ */

/** Donut of where the money sits, the total in the middle, and a bar per slice. */
export function Allocation() {
  const { items, wallets: data } = useAllAssets();
  const [hidden] = useHidden();
  const cur = data?.currency || 'USD';
  const parts = useMemo(() => {
    if (!data || !items) return null;
    const rows = [{ k: 'Cash', v: data.totals.fiat }, ...items.filter((x) => x.held && x.value > 0).map((x) => ({ k: x.symbol, v: x.value }))]
      .filter((r) => r.v > 0).sort((a, b) => b.v - a.v);
    const sum = rows.reduce((s, r) => s + r.v, 0);
    const top = rows.slice(0, 5);
    const rest = rows.slice(5).reduce((s, r) => s + r.v, 0);
    if (rest > 0) top.push({ k: 'Other', v: rest });
    let acc = 0;
    return {
      sum,
      rows: top.map((r, i) => { const pct = sum ? r.v / sum : 0; const o = { ...r, pct: pct * 100, frac: pct, offset: acc, color: ALLOC_COLORS[i % ALLOC_COLORS.length] }; acc += pct; return o; })
    };
  }, [data, items]);
  const R = 44; const C = 2 * Math.PI * R;

  return (
    <section className="lg-sheet lg-glow p-5 flex flex-col">
      <SheetHead title="Allocation" meta={parts?.rows.length ? `${parts.rows.length} parts` : null} />
      {!parts ? <div className="mt-5 mx-auto w-40 h-40 rounded-full skeleton" /> : (
        <>
          <div className="relative grid place-items-center py-5">
            <svg viewBox="0 0 120 120" className="lg-donut w-[164px] h-[164px]" role="img"
              aria-label={parts.rows.length ? parts.rows.map((r) => `${r.k} ${r.pct.toFixed(1)}%`).join(', ') : 'No balance yet'}>
              <circle cx="60" cy="60" r={R} fill="none" stroke="var(--line)" strokeWidth="12" />
              {parts.rows.map((r) => (
                <circle key={r.k} cx="60" cy="60" r={R} fill="none" stroke={r.color} strokeWidth="12" strokeLinecap={parts.rows.length > 1 ? 'round' : 'butt'}
                  strokeDasharray={`${Math.max(0.5, r.frac * C - (parts.rows.length > 1 ? 4 : 0))} ${C}`} strokeDashoffset={-r.offset * C} />
              ))}
            </svg>
            <div className="absolute text-center">
              <p className="lg-card-label !text-[9.5px]">Total</p>
              <p className="lg-donut-total">{hidden ? '••••' : money(parts.sum, cur)}</p>
            </div>
          </div>
          {!parts.rows.length ? (
            <p className="text-[12.5px] text-neutral-500 text-center">Your split between cash, crypto and markets shows here once you have a balance.</p>
          ) : (
            <ul className="space-y-3">
              {parts.rows.map((r) => (
                <li key={r.k}>
                  <p className="flex items-center gap-2 text-[12.5px] mb-1.5">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: r.color }} />
                    <span className="text-zinc-200 font-medium flex-1 truncate">{r.k}</span>
                    <span className="text-neutral-500 tabular-nums">{hidden ? '••••' : money(r.v, cur)}</span>
                    <span className="w-12 text-right text-zinc-100 font-semibold tabular-nums">{r.pct.toFixed(1)}%</span>
                  </p>
                  <span className="lg-weight block"><span style={{ width: `${r.pct}%`, background: r.color }} /></span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

/* ================================ shared ================================ */

const PENDING = new Set(['pending', 'processing', 'in_review', 'review', 'awaiting']);

/* ================================ market movers ================================ */

/** Heat map of the biggest markets: tile tint follows the 24h move. Or the same as a list. */
export function Movers({ desktop }) {
  const navigate = useNavigate();
  const m = useMarkets();
  const [view, setView] = useState('map');
  const cur = m?.currency || 'USD';
  const list = useMemo(() => (m?.markets || []).filter((a) => !STABLE.has(a.symbol)).slice(0, desktop ? 14 : 9), [m, desktop]);
  const maxAbs = Math.max(2, ...list.map((a) => Math.abs(a.change24h || 0)));
  const sorted = useMemo(() => [...list].sort((a, b) => (b.change24h || 0) - (a.change24h || 0)), [list]);
  const lines = useSparklines(view === 'list' ? sorted.map((a) => a.symbol) : []);
  const up = list.filter((a) => (a.change24h || 0) >= 0).length;

  return (
    <section className="lg-sheet p-5">
      <div className="flex items-end justify-between gap-3">
        <p className="lg-title">Market movers<span className="lg-meta">{list.length ? `${up} up · ${list.length - up} down` : ''}</span></p>
        <div className="lg-seg" role="tablist" aria-label="View">
          <button type="button" role="tab" aria-selected={view === 'map'} aria-label="Heat map" data-no-busy onClick={() => setView('map')} className={view === 'map' ? 'is-on' : ''}><LayoutGrid className="w-3.5 h-3.5" /></button>
          <button type="button" role="tab" aria-selected={view === 'list'} aria-label="List" data-no-busy onClick={() => setView('list')} className={view === 'list' ? 'is-on' : ''}><Rows3 className="w-3.5 h-3.5" /></button>
        </div>
      </div>
      {!list.length ? <div className="mt-4 h-56 rounded-[10px] skeleton" /> : view === 'map' ? (
        <div className={`lg-heat mt-4 ${desktop ? 'is-desk' : ''}`}>
          {list.map((a, i) => {
            const c = a.change24h || 0;
            const k = Math.min(1, Math.abs(c) / maxAbs);
            return (
              <button key={a.symbol} type="button" onClick={() => openCoin(navigate, a)} className={`lg-tile ${i === 0 ? 'is-lead' : ''}`}
                style={{ '--tint': c >= 0 ? 'var(--dash-up)' : 'var(--dash-down)', '--k': `${Math.round(10 + k * 46)}%` }}
                aria-label={`${a.name} ${c >= 0 ? 'up' : 'down'} ${Math.abs(c).toFixed(2)}%`}>
                <span className="flex items-center gap-1.5 min-w-0"><CoinIcon symbol={a.symbol} icon={a.icon} size={i === 0 ? 22 : 16} /><span className="lg-tile-sym">{a.symbol}</span></span>
                <span className="mt-auto">
                  <span className="lg-tile-pct">{c >= 0 ? '+' : '−'}{Math.abs(c).toFixed(2)}%</span>
                  <Flash value={a.price} className="lg-tile-price">{price(a.price, cur)}</Flash>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <ul className="mt-3">
          {sorted.map((a) => (
            <li key={a.symbol}>
              <button type="button" onClick={() => openCoin(navigate, a)} className="lg-row w-full flex items-center gap-3 py-2.5 px-2 text-left">
                <CoinIcon symbol={a.symbol} icon={a.icon} size={28} />
                <span className="flex-1 min-w-0"><span className="block text-[13px] font-semibold text-zinc-100 truncate">{a.name}</span><span className="block text-[11px] text-neutral-500">{a.symbol}</span></span>
                <Sparkline points={lines[a.symbol]} width={60} height={20} className="hidden min-[380px]:block" />
                <span className="w-[92px] text-right">
                  <Flash value={a.price} className="block text-[13px] font-semibold text-zinc-100 tabular-nums">{price(a.price, cur)}</Flash>
                  <span className="block text-[11px]"><Delta pct={a.change24h} /></span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ================================ activity ================================ */

const dayLabel = (d) => {
  const day = new Date(d); const now = new Date();
  const diff = Math.round((new Date(now.toDateString()) - new Date(day.toDateString())) / 864e5);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

/** The account ledger as a timeline, grouped by day; anything not settled says so. */
export function Timeline({ activity }) {
  const [hidden] = useHidden();
  const groups = useMemo(() => {
    const g = [];
    (activity || []).forEach((t) => {
      const k = dayLabel(t.createdAt);
      if (!g.length || g[g.length - 1].k !== k) g.push({ k, rows: [] });
      g[g.length - 1].rows.push(t);
    });
    return g;
  }, [activity]);
  return (
    <section className="lg-sheet p-5">
      <SheetHead title="Activity" action="History" to="/transactionhistory" />
      {!activity ? <div className="mt-4 space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-10 rounded-[10px] skeleton" />)}</div>
        : !activity.length ? (
          <div className="mt-4 lg-empty">
            <p className="text-[13px] text-zinc-200 font-semibold">No activity yet</p>
            <p className="text-[12px] text-neutral-500 mt-0.5">Deposits, conversions and trades will be listed here as they happen.</p>
          </div>
        ) : groups.map((g) => (
          <div key={g.k} className="mt-4">
            <p className="lg-label mb-2">{g.k}</p>
            <ol className="lg-timeline">
              {g.rows.map((t) => {
                const inflow = t.direction === 'in';
                const status = String(t.status || 'completed').toLowerCase();
                return (
                  <li key={t.id} className={inflow ? 'is-in' : ''}>
                    <span className="lg-dot">{inflow ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[12.5px] font-medium text-zinc-100 truncate first-letter:uppercase">{t.label}</span>
                      <span className="block text-[11px] text-neutral-500">
                        {new Date(t.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                        {status !== 'completed' && <span className={`lg-status ${PENDING.has(status) ? 'is-wait' : 'is-bad'}`}>{status.replace(/_/g, ' ')}</span>}
                      </span>
                    </span>
                    <span className={`text-[12.5px] font-semibold tabular-nums ${inflow ? 'lg-up' : 'text-zinc-200'}`}>{hidden ? '••••' : `${inflow ? '+' : '−'}${money(t.amount, t.currency)}`}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
    </section>
  );
}

/** One ledger fetch shared by Attention and Timeline. */
export function useActivity(limit = 8) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    let alive = true;
    cryptoApi.activity(limit).then((d) => alive && setItems(d?.transactions || [])).catch(() => alive && setItems([]));
    return () => { alive = false; };
  }, [limit]);
  return items;
}
