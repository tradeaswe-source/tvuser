// Public landing page for new visitors. Chart-first: live markets, a working chart,
// a heatmap and a screener, so visitors see the product before they sign up.
// A fixed WebGL stage (scene.js) sits behind the page. Scroll is turned into one
// eased timeline value t (0 to 5, one unit per chapter) that drives the 3D camera
// and each chapter's copy. Type is Clash Display + Manrope, as in the app.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, ChevronDown, Menu, X, Search, CandlestickChart, Activity, PenTool, Clock3, Columns2,
  LayoutGrid, SlidersHorizontal, TrendingUp, Bell, Globe2, MonitorSmartphone, ArrowUpDown,
} from 'lucide-react';
import { BrandLogo } from '../lib/useBrand';
import { API_BASE_URL } from '../api/config';
import { useLanguage, flagUrl } from '../lib/i18n';
import { HelpCategoryCard } from './Help';
import './landing.css';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const band = (x, a, b, c, d) => clamp((x - a) / (b - a)) * (1 - clamp((x - c) / (d - c))); // fade in a..b, out c..d
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------ content */

const FEATURES = [
  { icon: CandlestickChart, title: 'Charts', text: 'Candles, lines and areas on every timeframe.', to: 'chart' },
  { icon: LayoutGrid, title: 'Heatmap', text: 'The whole market, coloured by the day’s move.', to: 'heatmap' },
  { icon: SlidersHorizontal, title: 'Screener', text: 'Sort and filter by change, range and volume.', to: 'screener' },
  { icon: Globe2, title: 'Markets', text: 'Crypto around the clock, plus major currency pairs.', to: 'overview' },
  { icon: Bell, title: 'Notifications', text: 'Everything on your account, reported as it happens.', to: 'signup' },
  { icon: MonitorSmartphone, title: 'Any device', text: 'Phone, tablet or desktop, the same screen.', to: 'signup' },
];

// chapter 2: what the chart does, one step per screen of scroll
const CHART_STEPS = [
  { icon: CandlestickChart, title: 'Candles, bars and lines', text: 'Switch the chart style in a tap. Open, high, low and close for every period.' },
  { icon: Activity, title: 'Indicators on top', text: 'Moving averages, RSI, MACD, Bollinger Bands and volume, layered on the same chart.' },
  { icon: PenTool, title: 'Draw on the chart', text: 'Trend lines, horizontal levels, channels and ranges stay where you put them.' },
  { icon: Clock3, title: 'Every timeframe', text: 'From one minute to one month. Zoom out for the trend, in for the detail.' },
  { icon: Columns2, title: 'Side by side', text: 'Flip between coins and currency pairs without losing your place.' },
];

const SPOT = [
  { icon: LayoutGrid, title: 'Heatmap', text: 'Green and red at a glance, sized for the screen you are on.' },
  { icon: SlidersHorizontal, title: 'Screener', text: 'Sort by change, volume or range. Filter to gainers or losers.' },
  { icon: TrendingUp, title: 'Top movers', text: 'The biggest moves of the last 24 hours, updated live.' },
  { icon: Globe2, title: 'Currencies', text: 'Major pairs next to crypto, so the bigger picture is one tab away.' },
];

const TICKER = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX', 'LINK', 'DOT', 'TRX', 'TON', 'LTC', 'SHIB', 'NEAR', 'UNI', 'ATOM', 'APT', 'ARB', 'OP', 'SUI', 'PEPE', 'FIL', 'INJ'];
const NAMES = {
  BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', BNB: 'BNB', XRP: 'XRP', ADA: 'Cardano', DOGE: 'Dogecoin', AVAX: 'Avalanche', LINK: 'Chainlink',
  DOT: 'Polkadot', TRX: 'TRON', TON: 'Toncoin', LTC: 'Litecoin', SHIB: 'Shiba Inu', NEAR: 'NEAR', UNI: 'Uniswap', ATOM: 'Cosmos', APT: 'Aptos',
  ARB: 'Arbitrum', OP: 'Optimism', SUI: 'Sui', PEPE: 'Pepe', FIL: 'Filecoin', INJ: 'Injective',
};
const CARD_COINS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'ADA', 'AVAX'];
const FX = [['EUR', 'USD'], ['GBP', 'USD'], ['USD', 'JPY'], ['AUD', 'USD'], ['USD', 'CAD'], ['USD', 'CHF'], ['NZD', 'USD'], ['USD', 'CNY']];
const FLAG = { EUR: 'eu', USD: 'us', GBP: 'gb', JPY: 'jp', AUD: 'au', CAD: 'ca', CHF: 'ch', NZD: 'nz', CNY: 'cn' };
const INTERVALS = [['1h', '1H'], ['4h', '4H'], ['1d', '1D'], ['1w', '1W']];

/* ------------------------------------------------------------ data */

const BINANCE = 'https://data-api.binance.vision/api/v3';

function useMarket() {
  const [rows, setRows] = useState({});
  const [lines, setLines] = useState({});
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const symbols = encodeURIComponent(JSON.stringify(TICKER.map((c) => `${c}USDT`)));
        const data = await (await fetch(`${BINANCE}/ticker/24hr?symbols=${symbols}`)).json();
        if (alive && Array.isArray(data)) {
          setRows(Object.fromEntries(data.map((d) => [d.symbol.replace(/USDT$/, ''), {
            price: Number(d.lastPrice), change: Number(d.priceChangePercent), high: Number(d.highPrice), low: Number(d.lowPrice), vol: Number(d.quoteVolume),
          }])));
        }
      } catch { /* sections hide */ }
    };
    const loadLines = async () => {
      const out = {};
      await Promise.all(CARD_COINS.map(async (c) => {
        try {
          const k = await (await fetch(`${BINANCE}/klines?symbol=${c}USDT&interval=1h&limit=24`)).json();
          if (Array.isArray(k)) out[c] = k.map((r) => Number(r[4]));
        } catch { /* no line */ }
      }));
      if (alive) setLines(out);
    };
    load();
    loadLines();
    const id = setInterval(load, 15000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  return { rows, lines };
}

/** Daily reference rates for the major pairs (European Central Bank, via Frankfurter). */
function useForex() {
  const [fx, setFx] = useState([]);
  useEffect(() => {
    const from = new Date(Date.now() - 40 * 864e5).toISOString().slice(0, 10);
    const codes = [...new Set(FX.flat())].filter((c) => c !== 'USD').join(',');
    fetch(`https://api.frankfurter.dev/v1/${from}..?base=USD&symbols=${codes}`).then((r) => r.json()).then((d) => {
      const days = Object.keys(d?.rates || {}).sort();
      if (days.length < 2) return;
      setFx(FX.map(([b, q]) => {
        const series = days.map((day) => { const r = d.rates[day]; return b === 'USD' ? r[q] : 1 / r[b]; }).filter(Number.isFinite);
        const last = series[series.length - 1], prev = series[series.length - 2];
        return { b, q, price: last, change: ((last - prev) / prev) * 100, line: series, date: days[days.length - 1] };
      }));
    }).catch(() => {});
  }, []);
  return fx;
}

function useKlines(sym, interval, limit = 90) {
  const [data, setData] = useState([]);
  useEffect(() => {
    let alive = true;
    const load = () => fetch(`${BINANCE}/klines?symbol=${sym}USDT&interval=${interval}&limit=${limit}`).then((r) => r.json()).then((k) => {
      if (alive && Array.isArray(k)) setData(k.map((r) => ({ t: r[0], o: +r[1], h: +r[2], l: +r[3], c: +r[4], v: +r[5] })));
    }).catch(() => {});
    load();
    const id = setInterval(load, 20000);
    return () => { alive = false; clearInterval(id); };
  }, [sym, interval, limit]);
  return data;
}

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const on = () => setNarrow(window.innerWidth < 768);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return narrow;
}

const fmt = (n) => (n >= 1000 ? n.toLocaleString('en-US', { maximumFractionDigits: 0 }) : n >= 1 ? n.toFixed(2) : n >= 0.01 ? n.toFixed(4) : n.toPrecision(3));
const fmtFx = (n) => (n >= 20 ? n.toFixed(2) : n.toFixed(4));
const compact = (n) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const pct = (n) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;
const coinIcon = (c) => `https://assets.coincap.io/assets/icons/${c.toLowerCase()}@2x.png`;
const hideBroken = (e) => { e.currentTarget.style.visibility = 'hidden'; };

/* ------------------------------------------------------------ small pieces */

/** Headline that rises in letter by letter when it scrolls into view. Prefix a word with * to colour it. */
function Split({ text, as: Tag = 'h2', className = '', delay = 0, onLoad = false }) {
  const ref = useRef(null);
  const [on, setOn] = useState(onLoad);
  useEffect(() => {
    if (onLoad) return undefined;
    const el = ref.current;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [onLoad]);
  let n = 0;
  const words = text.split(' ');
  return (
    <Tag ref={ref} className={`ld-split ${on ? 'is-in' : ''} ${className}`} aria-label={text.replace(/\*/g, '')}>
      {words.map((w, wi) => {
        const accent = w.startsWith('*');
        const clean = w.replace(/\*/g, '');
        return (
          <span key={wi} className={`ld-sw ${accent ? 'is-accent' : ''}`} aria-hidden="true">
            {[...clean].map((ch, ci) => <span key={ci} className="ld-sc" style={{ transitionDelay: `${delay + (n++) * 22}ms` }}>{ch}</span>)}
            {wi < words.length - 1 && <span className="ld-sc">&nbsp;</span>}
          </span>
        );
      })}
    </Tag>
  );
}

function Spark({ data, up, h = 56 }) {
  if (!data || data.length < 2) return <div style={{ height: h }} />;
  const min = Math.min(...data), max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 200},${h - 2 - ((v - min) / (max - min || 1)) * (h - 8)}`).join(' ');
  return (
    <svg viewBox={`0 0 200 ${h}`} className="w-full" style={{ height: h }} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={up ? '#34d399' : '#f87171'} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="ld-spark" />
    </svg>
  );
}

/** Candlestick chart in SVG: price, volume, a 20-period average and a crosshair readout. */
function CandleChart({ data, height = 380, interactive = true, volume = true, average = true, className = '' }) {
  const [hover, setHover] = useState(null);
  const ref = useRef(null);
  if (data.length < 2) return <div className={`ld-chart-empty ${className}`} style={{ height }}><span /></div>;
  const W = 1000, H = height, padR = interactive ? 74 : 6, volH = volume ? H * 0.18 : 0, top = 10, bottom = H - volH - 18;
  const lo = Math.min(...data.map((d) => d.l)), hi = Math.max(...data.map((d) => d.h));
  const span = hi - lo || 1;
  const y = (v) => top + (1 - (v - lo) / span) * (bottom - top);
  const step = (W - padR) / data.length;
  const bw = Math.max(1.5, step * 0.62);
  const vmax = Math.max(...data.map((d) => d.v)) || 1;
  const ma = average ? data.map((_, i) => (i < 19 ? null : data.slice(i - 19, i + 1).reduce((s, d) => s + d.c, 0) / 20)) : [];
  const maPts = ma.map((v, i) => (v == null ? null : `${i * step + step / 2},${y(v)}`)).filter(Boolean).join(' ');
  const last = data[data.length - 1];
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => lo + span * f);
  const h = hover != null ? data[hover] : null;
  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    const i = Math.floor((((e.clientX - r.left) / r.width) * W) / step);
    setHover(i >= 0 && i < data.length ? i : null);
  };
  const shown = h || last;
  const up = shown.c >= shown.o;
  return (
    <div className={`ld-chart ${interactive ? 'is-interactive' : ''} ${className}`}>
      {interactive && (
        <p className="ld-chart-ohlc">
          <span>O <b>{fmt(shown.o)}</b></span><span>H <b>{fmt(shown.h)}</b></span><span>L <b>{fmt(shown.l)}</b></span><span>C <b className={up ? 'is-up' : 'is-down'}>{fmt(shown.c)}</b></span>
          {average && <span className="ld-chart-ma">MA 20</span>}
        </p>
      )}
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height }} className="w-full block"
        onPointerMove={interactive ? onMove : undefined} onPointerLeave={interactive ? () => setHover(null) : undefined} role="img" aria-label="Price chart">
        {ticks.map((v) => <line key={v} x1="0" x2={W - padR} y1={y(v)} y2={y(v)} className="ld-chart-grid" vectorEffect="non-scaling-stroke" />)}
        {volume && data.map((d, i) => {
          const vh = (d.v / vmax) * volH;
          return <rect key={`v${d.t}`} x={i * step + (step - bw) / 2} y={H - 18 - vh} width={bw} height={vh} className={d.c >= d.o ? 'ld-vol-up' : 'ld-vol-down'} />;
        })}
        {data.map((d, i) => {
          const cx = i * step + step / 2;
          return (
            <g key={d.t} className={d.c >= d.o ? 'ld-c-up' : 'ld-c-down'}>
              <line x1={cx} x2={cx} y1={y(d.h)} y2={y(d.l)} vectorEffect="non-scaling-stroke" />
              <rect x={cx - bw / 2} y={y(Math.max(d.o, d.c))} width={bw} height={Math.max(1, Math.abs(y(d.o) - y(d.c)))} />
            </g>
          );
        })}
        {average && maPts && <polyline points={maPts} className="ld-chart-mal" vectorEffect="non-scaling-stroke" />}
        <line x1="0" x2={W - padR} y1={y(last.c)} y2={y(last.c)} className="ld-chart-last" vectorEffect="non-scaling-stroke" />
        {h && <line x1={hover * step + step / 2} x2={hover * step + step / 2} y1={top} y2={H - 18} className="ld-chart-cross" vectorEffect="non-scaling-stroke" />}
      </svg>
      {interactive && (
        <div className="ld-chart-axis" style={{ height }}>
          {ticks.map((v) => <span key={v} style={{ top: `${(y(v) / H) * 100}%` }}>{fmt(v)}</span>)}
          <span className={`is-last ${last.c >= last.o ? 'is-up' : 'is-down'}`} style={{ top: `${(y(last.c) / H) * 100}%` }}>{fmt(last.c)}</span>
        </div>
      )}
    </div>
  );
}

/** Flag button that translates the page (same engine as the app's language menu). */
function LangSwitch({ wide = false, up = false }) {
  const { language, languages, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const off = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, []);
  const pick = async (code) => {
    setOpen(false);
    if (code === language.code) return;
    setBusy(true);
    try { await setLanguage(code); } catch { /* translator unavailable: stay in English */ } finally { setBusy(false); }
  };
  return (
    <div ref={ref} className={`ld-lang ${wide ? 'is-wide' : ''} ${up ? 'is-up' : ''}`} translate="no">
      <button type="button" className="ld-lang-btn" onClick={() => setOpen((v) => !v)} aria-haspopup="listbox" aria-expanded={open} aria-label={`Language: ${language.label}`}>
        <img src={flagUrl(language.countryCode)} alt="" className={busy ? 'animate-pulse' : ''} />
        <span>{wide ? language.label : language.code.slice(0, 2).toUpperCase()}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul role="listbox" className="ld-lang-list">
          {languages.map((l) => (
            <li key={l.code}>
              <button type="button" role="option" aria-selected={l.code === language.code} onClick={() => pick(l.code)} className={l.code === language.code ? 'is-on' : ''}>
                <img src={flagUrl(l.countryCode)} alt="" /><span>{l.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Market search, as in the header of a charting site. Picking one opens it on the chart below. */
function SymbolSearch({ rows, onPick }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const off = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, []);
  const list = TICKER.filter((c) => rows[c] && (`${c} ${NAMES[c]}`).toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6);
  const pick = (c) => { setOpen(false); setQ(''); onPick(c); };
  return (
    <div ref={ref} className="ld-search">
      <Search className="w-4 h-4 text-[#a1a1aa] shrink-0" />
      <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Enter' && list[0]) pick(list[0]); if (e.key === 'Escape') setOpen(false); }}
        placeholder="Search a market: BTC, Ethereum, Solana…" aria-label="Search markets" />
      <kbd>/</kbd>
      {open && list.length > 0 && (
        <ul className="ld-search-list" role="listbox">
          {list.map((c) => (
            <li key={c}>
              <button type="button" onClick={() => pick(c)}>
                <img src={coinIcon(c)} alt="" onError={hideBroken} />
                <span className="flex-1 min-w-0"><b>{c}USD</b><small>{NAMES[c]}</small></span>
                <span className="text-right"><b className="ld-mono">{fmt(rows[c].price)}</b><small className={rows[c].change >= 0 ? 'is-up' : 'is-down'}>{pct(rows[c].change)}</small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ page */

export default function Landing() {
  const canvasRef = useRef(null);
  const rootRef = useRef(null);
  const chapters = useRef([]);
  const stage = useRef(null);
  const [brand, setBrand] = useState('');
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mega, setMega] = useState(false);
  const [help, setHelp] = useState([]);
  const [gl, setGl] = useState(true);
  const [chap, setChap] = useState(0);
  const [step, setStep] = useState(0);
  const [sym, setSym] = useState('BTC');
  const [iv, setIv] = useState('4h');
  const [tab, setTab] = useState('crypto');
  const [scr, setScr] = useState({ key: 'vol', dir: -1, filter: 'all' });
  const narrow = useNarrow();
  const { rows, lines } = useMarket();
  const fx = useForex();
  const heroK = useKlines('BTC', '1h', 40);
  const chartK = useKlines(sym, iv, narrow ? 60 : 90);

  useEffect(() => { fetch(`${API_BASE_URL}/public/faq/categories`).then((r) => r.json()).then((j) => setHelp(Array.isArray(j.data) ? j.data : [])).catch(() => {}); }, []);

  // 3D stage
  useEffect(() => {
    let disposed = false;
    const mobile = window.innerWidth < 768 || matchMedia('(pointer: coarse)').matches;
    import('./scene.js').then(({ createStage }) => {
      if (disposed || !canvasRef.current) return;
      try {
        stage.current = createStage(canvasRef.current, { mobile });
        if (reducedMotion()) stage.current.setStill(true);
      } catch { setGl(false); }
    }).catch(() => setGl(false));
    return () => { disposed = true; stage.current?.dispose(); stage.current = null; };
  }, []);

  // Scroll timeline
  useEffect(() => {
    const still = reducedMotion();
    let raf, cur = 0, lastChap = 0, lastStep = 0;
    const root = rootRef.current;
    const tick = () => {
      const vh = window.innerHeight;
      let t = 0;
      chapters.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const last = i === chapters.current.length - 1;
        t += last ? clamp((vh - r.top) / Math.max(1, el.offsetHeight)) : clamp(-r.top / Math.max(1, el.offsetHeight - vh));
      });
      // Gentle follow: the scene and copy glide after the scroll instead of snapping to it.
      cur = still ? t : cur + (t - cur) * 0.07;
      if (Math.abs(t - cur) < 0.0004) cur = t;
      root.style.setProperty('--t', cur.toFixed(4));
      stage.current?.setTimeline(cur);

      const c0 = clamp(cur), c1 = clamp(cur - 1), c2 = clamp(cur - 2), c3 = clamp(cur - 3);
      // Each line of copy holds fully visible for a long stretch of scroll before it hands over.
      root.style.setProperty('--h1', (1 - clamp((c0 - 0.34) / 0.22)).toFixed(3));
      root.style.setProperty('--h2', band(c0, 0.6, 0.72, 0.95, 1.04).toFixed(3));
      root.style.setProperty('--m1', band(c1, 0.0, 0.12, 0.42, 0.52).toFixed(3));
      root.style.setProperty('--m2', band(c1, 0.5, 0.62, 0.96, 1.05).toFixed(3));
      root.style.setProperty('--s0', band(c2, 0.0, 0.06, 0.96, 1.0).toFixed(3));
      root.style.setProperty('--v1', band(c3, 0.0, 0.12, 0.94, 1.0).toFixed(3));
      root.style.setProperty('--v2', band(c3, 0.42, 0.55, 0.97, 1.02).toFixed(3));

      const cn = Math.min(4, Math.floor(cur + 0.35));
      if (cn !== lastChap) { lastChap = cn; setChap(cn); }
      const k = Math.min(CHART_STEPS.length - 1, Math.floor(clamp((c2 - 0.06) / 0.86) * CHART_STEPS.length));
      if (k !== lastStep) { lastStep = k; setStep(k); }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Reveal on scroll (re-run when data-driven sections appear)
  const loaded = Object.keys(rows).length > 0;
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll('.ld-reveal:not(.is-in)').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [loaded, fx.length, help.length, tab]);

  useEffect(() => {
    const onScroll = () => { setSolid(window.scrollY > 30); setMega(false); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    fetch(`${API_BASE_URL}/public/settings`).then((r) => r.json()).then((d) => setBrand(d?.settings?.websiteName || '')).catch(() => {});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // "/" focuses the market search, as on charting sites
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || /input|textarea|select/i.test(document.activeElement?.tagName || '')) return;
      const el = document.querySelector('.ld-search input');
      if (el && el.offsetParent) { e.preventDefault(); el.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [menu]);

  const ch = (i) => (el) => { chapters.current[i] = el; };
  const go = (id) => (e) => {
    e?.preventDefault();
    setMenu(false);
    setMega(false);
    const el = document.getElementById(id);
    if (!el) return;
    const sticky = ['top', 'markets', 'charts', 'spot'].includes(id);
    const extra = id === 'markets' ? el.offsetHeight * 0.18 : id === 'spot' ? el.offsetHeight * 0.55 : 0;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + extra - (sticky ? 0 : 90), behavior: 'smooth' });
  };
  const openChart = (c) => { setSym(c); go('chart')(); };
  const year = new Date().getFullYear();
  const coins = useMemo(() => TICKER.filter((c) => rows[c]).map((c) => ({ c, ...rows[c] })), [rows]);
  const movers = useMemo(() => [...coins].sort((a, b) => b.change - a.change), [coins]);
  const screen = useMemo(() => {
    let list = coins;
    if (scr.filter === 'gainers') list = list.filter((r) => r.change > 0);
    if (scr.filter === 'losers') list = list.filter((r) => r.change < 0);
    const val = (r) => (scr.key === 'range' ? (r.high - r.low) / r.low : scr.key === 'sym' ? r.c : r[scr.key]);
    return [...list].sort((a, b) => { const x = val(a), y = val(b); return (x > y ? 1 : x < y ? -1 : 0) * scr.dir; });
  }, [coins, scr]);
  const sortBy = (key) => setScr((s) => ({ ...s, key, dir: s.key === key ? -s.dir : key === 'sym' ? 1 : -1 }));
  const chartRow = rows[sym];
  const nav = [['Charts', 'chart'], ['Markets', 'overview'], ['Heatmap', 'heatmap'], ['Screener', 'screener']];
  const tiles = coins.length >= 18 ? [...coins].sort((a, b) => b.vol - a.vol).slice(0, 18) : [];
  const overview = tab === 'crypto' ? CARD_COINS.map((c) => coins.find((r) => r.c === c)).filter(Boolean)
    : tab === 'gainers' ? movers.slice(0, 8) : [...movers].reverse().slice(0, 8);

  return (
    <div ref={rootRef} className="ld">
      <canvas ref={canvasRef} className="ld-canvas" aria-hidden="true" style={{ display: gl ? 'block' : 'none' }} />
      <div className="ld-vignette" aria-hidden="true" />
      <div className="ld-grain" aria-hidden="true" />
      <nav className={`ld-dots ${chap >= 4 ? 'is-gone' : ''}`} aria-label="Chapters">
        {[['top', 'Overview'], ['markets', 'Live'], ['charts', 'Charts'], ['spot', 'Discover']].map(([id, label], i) => (
          <a key={id} href={`#${id}`} onClick={go(id)} className={chap === i ? 'is-on' : ''}><span>{label}</span><i /></a>
        ))}
      </nav>

      {/* Language: always within reach, floating in the corner */}
      <div className="ld-lang-float"><LangSwitch wide up /></div>

      {/* ---------------- top bar: live ticker + nav ---------------- */}
      <header className={`ld-nav ${solid ? 'is-solid' : ''}`}>
        {coins.length > 0 && (
          <div className="ld-ticker" aria-label="Live prices">
            <div className="ld-marquee">
              {[...coins, ...coins].map((r, i) => (
                <button type="button" key={i} className="ld-tick" onClick={() => openChart(r.c)} tabIndex={i < coins.length ? 0 : -1}>
                  <b>{r.c}</b><span>{fmt(r.price)}</span>
                  <span className={r.change >= 0 ? 'text-emerald-400' : 'text-red-400'}>{pct(r.change)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="max-w-[1320px] mx-auto flex items-center justify-between h-16 md:h-[68px] px-5 md:px-8">
          <a href="#top" onClick={go('top')} className="flex items-center gap-2.5 min-w-0 mr-3">
            <BrandLogo className="w-8 h-8" />
          </a>
          <nav className="hidden lg:flex items-center gap-1 text-[14px]" onMouseLeave={() => setMega(false)}>
            <div className="relative">
              <button type="button" className={`ld-navlink ${mega ? 'is-on' : ''}`} onMouseEnter={() => setMega(true)} onClick={() => setMega((v) => !v)} aria-expanded={mega}>
                Features <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${mega ? 'rotate-180' : ''}`} />
              </button>
              <div className={`ld-mega ${mega ? 'is-open' : ''}`}>
                <div className="grid grid-cols-2 gap-1">
                  {FEATURES.map(({ icon: Icon, title, text, to }) => {
                    const inner = <><span className="ld-mega-icon"><Icon className="w-[18px] h-[18px]" strokeWidth={1.8} /></span><span><b>{title}</b><small>{text}</small></span></>;
                    return to === 'signup'
                      ? <Link key={title} to="/signup" className="ld-mega-item">{inner}</Link>
                      : <a key={title} href={`#${to}`} onClick={go(to)} className="ld-mega-item">{inner}</a>;
                  })}
                </div>
              </div>
            </div>
            {nav.map(([label, id]) => <a key={id} href={`#${id}`} onClick={go(id)} className="ld-navlink">{label}</a>)}
            {help.length ? <a href="#faq" onClick={go('faq')} className="ld-navlink">Help</a> : <Link to="/help" className="ld-navlink">Help</Link>}
            <Link to="/blog" className="ld-navlink">Blog</Link>
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            {/* On phones "Log in" lives in the menu so the header never overflows. */}
            <Link to="/auth" className="ld-btn ld-btn-ghost !h-10 !px-3 sm:!px-5 !text-[14px] max-sm:!hidden">Log in</Link>
            <Link to="/signup" className="ld-btn ld-btn-light !h-10 !px-4 sm:!px-5 !text-[14px] whitespace-nowrap">Get started</Link>
            <button type="button" className="ld-burger inline-flex lg:hidden" onClick={() => setMenu((v) => !v)} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu}>
              {menu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* mobile menu */}
      <div className={`ld-sheet ${menu ? 'is-open' : ''}`} aria-hidden={!menu}>
        <div className="px-6 pt-32 pb-10 h-full overflow-y-auto flex flex-col">
          {[...nav, ...(help.length ? [['Help', 'faq']] : [])].map(([label, id], i) => (
            <a key={id} href={`#${id}`} onClick={go(id)} className="ld-sheet-link" style={{ transitionDelay: menu ? `${80 + i * 50}ms` : '0ms' }}>{label}<ArrowUpRight className="w-5 h-5 text-neutral-500" /></a>
          ))}
          <Link to="/blog" className="ld-sheet-link">Blog<ArrowUpRight className="w-5 h-5 text-neutral-500" /></Link>
          {!help.length && <Link to="/help" className="ld-sheet-link">Help<ArrowUpRight className="w-5 h-5 text-neutral-500" /></Link>}
          <div className="mt-auto pt-10 grid grid-cols-2 gap-3">
            <Link to="/auth" className="ld-btn ld-btn-glass">Log in</Link>
            <Link to="/signup" className="ld-btn ld-btn-light">Get started</Link>
          </div>
        </div>
      </div>

      {/* ---------------- 0. hero ---------------- */}
      <section id="top" ref={ch(0)} className="relative" style={{ height: '260vh' }}>
        <div className="ld-stick">
          <div className="ld-fade ld-hero" style={{ '--o': 'var(--h1, 1)', '--y': 'calc((1 - var(--h1, 1)) * -50px)' }}>
            <div className="ld-hero-copy">
              <p className="ld-pill ld-rise" style={{ animationDelay: '150ms' }}><span className="ld-pill-live"><i />Live</span>Crypto and currency markets, around the clock</p>
              <Split as="h1" onLoad delay={300} className="ld-hero-title ld-shine" text="See the market *before it moves." />
              <p className="ld-lead ld-hero-lead ld-rise" style={{ animationDelay: '1100ms' }}>Live charts, a market heatmap, a screener and every major coin and currency pair on one clean screen. Open a chart in a second, on any device.</p>
              <div className="ld-rise mt-7 ld-hero-search" style={{ animationDelay: '1200ms' }}>
                <SymbolSearch rows={rows} onPick={openChart} />
              </div>
              <div className="mt-5 flex flex-wrap gap-3 ld-rise ld-hero-ctas" style={{ animationDelay: '1300ms' }}>
                <Link to="/signup" className="ld-btn ld-btn-light">Get started, it’s free<ArrowRight className="w-4 h-4" /></Link>
                <a href="#chart" onClick={go('chart')} className="ld-btn ld-btn-glass">Open a live chart<ArrowUpRight className="w-4 h-4" /></a>
              </div>
            </div>
            <div className="ld-hero-float" aria-hidden="true">
              {[['ETH', 'is-a'], ['SOL', 'is-b']].map(([c, pos]) => rows[c] && (
                <span key={c} className={`ld-chip ${pos}`}><img src={coinIcon(c)} alt="" onError={hideBroken} /><span>{c}</span><b className="ld-mono">{fmt(rows[c].price)}</b><em className={rows[c].change >= 0 ? 'is-up' : 'is-down'}>{pct(rows[c].change)}</em></span>
              ))}
              {heroK.length > 1 && rows.BTC && (
                <div className="ld-pcard">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-2 min-w-0"><img src={coinIcon('BTC')} alt="" className="w-5 h-5 rounded-full" /><b className="text-[13px]">BTCUSD</b><span className="ld-label !text-[9.5px] !tracking-[.12em]">1H</span></p>
                    <span className={`ld-pcard-pill ${rows.BTC.change >= 0 ? 'is-up' : 'is-down'}`}>{pct(rows.BTC.change)}</span>
                  </div>
                  <p className="ld-pcard-value">{fmt(rows.BTC.price)}</p>
                  <CandleChart data={heroK} height={110} interactive={false} volume={false} className="mt-2" />
                  <div className="ld-pcard-foot"><span>24h high <b>{fmt(rows.BTC.high)}</b></span><span>24h low <b>{fmt(rows.BTC.low)}</b></span></div>
                </div>
              )}
            </div>
          </div>
          <div className="ld-fade absolute inset-x-0 top-[16vh] md:top-[17vh] text-center px-6" style={{ '--o': 'var(--h2, 0)', '--y': 'calc((1 - var(--h2, 0)) * 30px)' }}>
            <h2 className="ld-display">Every chart. <em>One screen.</em></h2>
          </div>
        </div>
      </section>

      {/* ---------------- 1. live markets ---------------- */}
      <section id="markets" ref={ch(1)} className="relative" style={{ height: '320vh' }}>
        <div className="ld-stick">
          <div className="ld-fade absolute inset-x-0 top-[17vh] text-center px-6" style={{ '--o': 'var(--m1, 0)', '--y': 'calc((1 - var(--m1, 0)) * 30px)' }}>
            <h2 className="ld-display max-w-[16ch] mx-auto">Markets that <em>never sleep.</em></h2>
            <p className="ld-lead mt-5 max-w-[470px] mx-auto">Crypto prices stream in as they trade, day and night, with the major currency pairs alongside.</p>
          </div>
          <div className="ld-fade absolute inset-x-0 bottom-[4vh] md:bottom-[8vh] px-4" style={{ '--o': 'var(--m2, 0)', '--y': 'calc((1 - var(--m2, 0)) * 30px)' }}>
            <div className="max-w-[1100px] mx-auto ld-glass rounded-[24px] px-4 py-5 md:px-7 md:py-6">
              <div className="flex items-center justify-between mb-4 md:mb-5">
                <p className="ld-label flex items-center gap-2"><span className="ld-dot-live" />Right now</p>
                <a href="#overview" onClick={go('overview')} className="text-[12px] text-[#fb9b4b] inline-flex items-center gap-1">All markets<ArrowRight className="w-3.5 h-3.5" /></a>
              </div>
              {CARD_COINS.some((c) => rows[c]) && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {CARD_COINS.slice(0, 4).filter((c) => rows[c]).map((c) => (
                    <button type="button" key={c} onClick={() => openChart(c)} className="ld-board-cell">
                      <p className="flex items-center justify-between"><span className="ld-label !tracking-[.1em]">{c}USD</span><span className={`ld-mono text-[11.5px] ${rows[c].change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{pct(rows[c].change)}</span></p>
                      <p className="ld-num text-[clamp(20px,2.2vw,30px)] mt-1.5 text-left">{fmt(rows[c].price)}</p>
                      <div className="mt-1"><Spark data={lines[c]} up={rows[c].change >= 0} h={34} /></div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 2. charts ---------------- */}
      <section id="charts" ref={ch(2)} className="relative" style={{ height: `${140 + CHART_STEPS.length * 100}vh` }}>
        <div className="ld-stick">
          <div className="ld-fade absolute inset-0" style={{ '--o': 'var(--s0, 0)' }}>
            <div className="ld-steps">
              <p className="ld-label">The chart</p>
              <h2 className="ld-h2 mt-3 max-w-[13ch]">Everything you need on <em>one chart.</em></h2>
              <ol className="mt-8 md:mt-10">
                {CHART_STEPS.map(({ icon: Icon, title, text }, i) => (
                  <li key={title} className={`ld-stepitem ${i === step ? 'is-on' : ''} ${i < step ? 'is-past' : ''}`}>
                    <span className="ld-stepicon"><Icon className="w-4 h-4" strokeWidth={1.8} /></span>
                    <div><p className="ld-steptitle">{title}</p><p className="ld-steptext">{text}</p></div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 3. discover ---------------- */}
      <section id="spot" ref={ch(3)} className="relative" style={{ height: '320vh' }}>
        <div className="ld-stick">
          <div className="ld-fade absolute inset-x-0 top-[15vh] md:top-[16vh] text-center px-6" style={{ '--o': 'var(--v1, 0)', '--y': 'calc((1 - var(--v1, 0)) * 30px)' }}>
            <h2 className="ld-display">Spot the move <em>sooner.</em></h2>
            <p className="ld-lead mt-5 max-w-[440px] mx-auto">Sort, filter and scan the whole market instead of checking coins one by one.</p>
          </div>
          <div className="ld-fade absolute inset-x-0 bottom-[5vh] md:bottom-[6vh] px-4" style={{ '--o': 'var(--v2, 0)', '--y': 'calc((1 - var(--v2, 0)) * 30px)' }}>
            <div className="max-w-[1100px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-2.5 md:gap-3">
              {SPOT.map(({ icon: Icon, title, text }) => (
                <div key={title} className="ld-glass rounded-[18px] p-3.5 md:p-4">
                  <div className="flex items-center gap-2"><Icon className="w-4 h-4 text-[#fb9b4b] shrink-0" strokeWidth={1.8} /><p className="text-[13px] md:text-[14px] font-medium">{title}</p></div>
                  <p className="hidden md:block text-[12px] text-[#a1a1aa] mt-1.5 leading-relaxed">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 4. the tools (camera pulls wide behind them) ---------------- */}
      <div ref={ch(4)} className="relative">
        <div className="ld-strip" aria-label="Features">
          <div className="ld-strip-track">
            {[0, 1].map((k) => FEATURES.map((p) => <span key={`${k}${p.title}`} aria-hidden={k === 1 || undefined}><p.icon className="w-4 h-4" strokeWidth={1.8} />{p.title}</span>))}
          </div>
        </div>

        {/* live chart */}
        <section id="chart" className="relative px-5 md:px-8 pt-20 md:pt-28 pb-14 md:pb-20">
          <div className="max-w-[1240px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7 md:mb-9">
              <div>
                <p className="ld-label">Live chart</p>
                <Split className="ld-h2 mt-3" text="Try it, *right here." />
              </div>
              <p className="ld-lead max-w-[380px]">Pick a coin and a timeframe. Hover the chart to read any candle.</p>
            </div>
            <div className="ld-workspace ld-glass ld-reveal">
              <div className="ld-ws-bar">
                <div className="ld-ws-syms">
                  {CARD_COINS.map((c) => (
                    <button key={c} type="button" onClick={() => setSym(c)} className={c === sym ? 'is-on' : ''}>
                      <img src={coinIcon(c)} alt="" onError={hideBroken} />{c}
                    </button>
                  ))}
                </div>
                <div className="ld-ws-iv" role="tablist" aria-label="Timeframe">
                  {INTERVALS.map(([v, l]) => <button key={v} type="button" role="tab" aria-selected={iv === v} onClick={() => setIv(v)} className={iv === v ? 'is-on' : ''}>{l}</button>)}
                </div>
              </div>
              <div className="ld-ws-head">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={coinIcon(sym)} alt="" className="w-9 h-9 rounded-full" onError={hideBroken} />
                  <div className="min-w-0"><p className="font-semibold text-[15px] leading-tight">{sym}USD <span className="text-[#71717a] font-normal">· {NAMES[sym]}</span></p><p className="ld-label !text-[10px] mt-0.5">{INTERVALS.find((i) => i[0] === iv)[1]} candles · live</p></div>
                </div>
                {chartRow && (
                  <div className="flex items-end gap-5">
                    <div className="text-right"><p className="ld-num text-[26px] leading-none">{fmt(chartRow.price)}</p><p className={`ld-mono text-[12px] mt-1 ${chartRow.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{pct(chartRow.change)} 24h</p></div>
                    <dl className="ld-ws-stats max-md:hidden">
                      <div><dt>24h high</dt><dd>{fmt(chartRow.high)}</dd></div>
                      <div><dt>24h low</dt><dd>{fmt(chartRow.low)}</dd></div>
                      <div><dt>24h volume</dt><dd>${compact(chartRow.vol)}</dd></div>
                    </dl>
                  </div>
                )}
              </div>
              <CandleChart data={chartK} height={narrow ? 280 : 400} />
            </div>
          </div>
        </section>

        {/* markets overview */}
        <section id="overview" className="relative px-5 md:px-8 py-14 md:py-20">
          <div className="max-w-[1240px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8 md:mb-10">
              <div>
                <p className="ld-label">Markets</p>
                <Split className="ld-h2 mt-3" text="The market at a *glance." />
              </div>
              <div className="ld-tabs" role="tablist" aria-label="Market">
                {[['crypto', 'Crypto'], ['forex', 'Currencies'], ['gainers', 'Top gainers'], ['losers', 'Top losers']].map(([v, l]) => (
                  <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className={tab === v ? 'is-on' : ''}>{l}</button>
                ))}
              </div>
            </div>
            {tab === 'forex' ? (
              <>
                <div className="ld-cards">
                  {fx.map((r, i) => (
                    <article key={r.b + r.q} className="ld-coin ld-glass ld-reveal" style={{ transitionDelay: `${i * 60}ms` }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="ld-flags"><img src={flagUrl(FLAG[r.b])} alt="" /><img src={flagUrl(FLAG[r.q])} alt="" /></span>
                          <div><p className="font-medium text-[14px] leading-tight">{r.b}/{r.q}</p><p className="text-[11px] text-[#71717a]">Reference rate</p></div>
                        </div>
                        <span className={`ld-mono text-[12px] ${r.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{pct(r.change)}</span>
                      </div>
                      <div className="mt-5"><Spark data={r.line} up={r.change >= 0} /></div>
                      <p className="ld-num text-[20px] mt-4">{fmtFx(r.price)}</p>
                    </article>
                  ))}
                </div>
                {fx[0] && <p className="text-[11.5px] text-[#71717a] mt-4">Daily reference rates from the European Central Bank, last updated {fx[0].date}.</p>}
                {!fx.length && <p className="text-[13px] text-[#a1a1aa]">Currency rates are unavailable right now.</p>}
              </>
            ) : (
              <div className="ld-cards">
                {overview.map((r, i) => {
                  const up = r.change >= 0;
                  return (
                    <button type="button" key={`${tab}${r.c}`} onClick={() => openChart(r.c)} className="ld-coin ld-glass ld-reveal text-left" style={{ transitionDelay: `${i * 60}ms` }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <img src={coinIcon(r.c)} alt="" className="w-8 h-8 rounded-full" loading="lazy" onError={hideBroken} />
                          <div><p className="font-medium text-[14px] leading-tight">{r.c}</p><p className="text-[11px] text-[#71717a]">{NAMES[r.c]}</p></div>
                        </div>
                        <span className={`ld-mono text-[12px] ${up ? 'text-emerald-400' : 'text-red-400'}`}>{pct(r.change)}</span>
                      </div>
                      <div className="mt-5">{lines[r.c] ? <Spark data={lines[r.c]} up={up} /> : <div className="ld-range is-card"><span style={{ left: `${clamp((r.price - r.low) / ((r.high - r.low) || 1)) * 100}%` }} /><small>24h range</small></div>}</div>
                      <p className="ld-num text-[20px] mt-4">{fmt(r.price)}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* heatmap */}
        {tiles.length > 0 && (
          <section id="heatmap" className="relative px-5 md:px-8 py-14 md:py-20">
            <div className="max-w-[1240px] mx-auto">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                  <p className="ld-label">Heatmap</p>
                  <Split className="ld-h2 mt-3" text="Read the room in *one look." />
                </div>
                <div className="ld-legend" aria-hidden="true"><span>-5%</span><i /><span>+5%</span></div>
              </div>
              <div className="ld-heat ld-reveal">
                {tiles.map((r, i) => {
                  const k = clamp(Math.abs(r.change) / 5);
                  const bg = r.change >= 0 ? `rgba(16,185,129,${0.14 + k * 0.62})` : `rgba(239,68,68,${0.14 + k * 0.62})`;
                  return (
                    <button type="button" key={r.c} onClick={() => openChart(r.c)} className={`ld-heat-tile ${i < 2 ? 'is-big' : ''}`} style={{ background: bg }}>
                      <b>{r.c}</b><span className="ld-mono">{pct(r.change)}</span><small>{fmt(r.price)}</small>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11.5px] text-[#71717a] mt-4">The 18 most traded coins by 24-hour volume, coloured by their 24-hour change.</p>
            </div>
          </section>
        )}

        {/* screener */}
        {coins.length > 0 && (
          <section id="screener" className="relative px-5 md:px-8 py-14 md:py-20">
            <div className="max-w-[1240px] mx-auto">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
                <div>
                  <p className="ld-label">Screener</p>
                  <Split className="ld-h2 mt-3" text="Sort it *your way." />
                </div>
                <div className="ld-tabs" role="tablist" aria-label="Filter">
                  {[['all', 'All'], ['gainers', 'Gainers'], ['losers', 'Losers']].map(([v, l]) => (
                    <button key={v} type="button" role="tab" aria-selected={scr.filter === v} onClick={() => setScr((s) => ({ ...s, filter: v }))} className={scr.filter === v ? 'is-on' : ''}>{l}</button>
                  ))}
                </div>
              </div>
              <div className="ld-glass ld-table-wrap ld-reveal">
                <table className="ld-table">
                  <thead>
                    <tr>
                      {[['sym', 'Symbol'], ['price', 'Price'], ['change', '24h change'], ['range', '24h range'], ['vol', 'Volume']].map(([k, l]) => (
                        <th key={k} className={k === 'range' ? 'max-md:hidden' : ''} aria-sort={scr.key === k ? (scr.dir > 0 ? 'ascending' : 'descending') : undefined}>
                          <button type="button" onClick={() => sortBy(k)} className={scr.key === k ? 'is-on' : ''}>{l}<ArrowUpDown className="w-3 h-3" /></button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {screen.slice(0, 12).map((r) => (
                      <tr key={r.c} onClick={() => openChart(r.c)}>
                        <td><span className="flex items-center gap-2.5"><img src={coinIcon(r.c)} alt="" onError={hideBroken} /><b>{r.c}</b><small className="max-sm:hidden">{NAMES[r.c]}</small></span></td>
                        <td className="ld-mono">{fmt(r.price)}</td>
                        <td><span className={`ld-chg ${r.change >= 0 ? 'is-up' : 'is-down'}`}>{pct(r.change)}</span></td>
                        <td className="max-md:hidden"><div className="ld-range"><span style={{ left: `${clamp((r.price - r.low) / ((r.high - r.low) || 1)) * 100}%` }} /></div></td>
                        <td className="ld-mono text-[#a1a1aa]">${compact(r.vol)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!screen.length && <p className="p-6 text-[13px] text-[#a1a1aa]">Nothing matches this filter right now.</p>}
              </div>
            </div>
          </section>
        )}

        {/* Help Center: FAQ categories from the admin */}
        {help.length > 0 && (
          <section id="faq" className="relative px-5 md:px-8 py-20 md:py-28">
            <div className="max-w-[1320px] mx-auto">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div>
                  <p className="ld-label">Help Center</p>
                  <Split className="ld-h2 mt-3" text="Good to *know." />
                </div>
                <Link to="/help" className="ld-btn ld-btn-glass shrink-0">Visit the Help Center<ArrowUpRight className="w-4 h-4" /></Link>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {help.slice(0, 6).map((c, i) => <HelpCategoryCard key={c.id} c={c} i={i} />)}
              </div>
            </div>
          </section>
        )}

        {/* closing call */}
        <section className="relative px-5 md:px-8 pt-6 pb-20 md:pb-28">
          <div className="ld-cta ld-glass max-w-[860px] mx-auto text-center">
            <Split className="ld-display" text="Your markets, *one tap away." />
            <p className="ld-lead mt-4 ld-reveal max-w-[520px] mx-auto">Create a free account and pick up where you left off on any device.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 ld-reveal">
              <Link to="/signup" className="ld-btn ld-btn-light">Get started, it’s free<ArrowRight className="w-4 h-4" /></Link>
              <Link to="/auth" className="ld-btn ld-btn-glass">Log in</Link>
            </div>
          </div>
        </section>
      </div>

      {/* ---------------- footer ---------------- */}
      <footer className="ld-footer relative px-5 md:px-8 pt-10 pb-8">
        <div className="max-w-[1240px] mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-center gap-4">
            <BrandLogo className="w-7 h-7" />
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-[#a1a1aa]">
            {nav.map(([label, id]) => <a key={id} href={`#${id}`} onClick={go(id)} className="hover:text-white">{label}</a>)}
            <Link to="/help" className="hover:text-white">Help Center</Link>
            <Link to="/blog" className="hover:text-white">Blog</Link>
            <Link to="/auth" className="hover:text-white">Log in</Link>
          </nav>
        </div>
        <div className="max-w-[1240px] mx-auto mt-8 pt-6 ld-foot-base flex flex-col md:flex-row gap-3 md:justify-between text-[11px] text-[#71717a]">
          <p>© {year}{brand ? ` ${brand}` : ''}. All rights reserved.</p>
          <p className="max-w-[600px] leading-relaxed md:text-right">Market data is for information only and may be delayed. Crypto prices from Binance; currency rates are daily reference rates from the European Central Bank. Nothing on this site is a recommendation.</p>
        </div>
      </footer>
    </div>
  );
}
