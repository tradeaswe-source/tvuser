// Small shared live ticker for the app shell (sidebar and top bar). One request every 30s
// for all listeners, straight from Binance's public market-data API.
import { useEffect, useState } from 'react';

const URL = 'https://data-api.binance.vision/api/v3/ticker/24hr';
export const SHELL_COINS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'];

let data = null;
let timer = null;
const subs = new Set();

async function pull() {
  try {
    const r = await fetch(`${URL}?symbols=${encodeURIComponent(JSON.stringify(SHELL_COINS))}`);
    if (!r.ok) return;
    const rows = await r.json();
    data = rows.map((t) => ({ symbol: t.symbol.replace('USDT', ''), price: Number(t.lastPrice), change: Number(t.priceChangePercent) }));
    subs.forEach((fn) => fn(data));
  } catch { /* offline: keep the last values */ }
}

export function useTicker() {
  const [rows, setRows] = useState(data);
  useEffect(() => {
    subs.add(setRows);
    if (!timer) { pull(); timer = setInterval(() => { if (!document.hidden) pull(); }, 30000); }
    return () => {
      subs.delete(setRows);
      if (!subs.size) { clearInterval(timer); timer = null; }
    };
  }, []);
  return rows;
}

export const fmtPrice = (n) => (n >= 1000 ? n.toLocaleString(undefined, { maximumFractionDigits: 0 })
  : n.toLocaleString(undefined, { maximumFractionDigits: n >= 1 ? 2 : 4 }));
