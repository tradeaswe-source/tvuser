// Command palette: jump to any page by typing. Opens with Ctrl/⌘ K, with "/" when no
// field has focus, or from anywhere via openCommandPalette(). Same pages as the sidebar.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, CornerDownLeft, ArrowUp, ArrowDown } from "lucide-react";
import { NAV_GROUPS } from "../desktop/DesktopSidebar";

const EVENT = "tv:command-palette";
export const openCommandPalette = () => window.dispatchEvent(new Event(EVENT));
export const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || "");

// Extra words so people find a page by what they want to do, not only by its name.
const ALIASES = {
  "/deposite": "add money fund top up pay in", "/withdraw": "cash out send payout", "/transactionhistory": "history ledger activity",
  "/settings": "account profile password security", "/support": "help ticket contact", "/trademain": "buy sell chart",
  "/accountupgrade": "plan tier vip", "/cold-storage": "vault save lock", "/assets": "portfolio wallet balance holdings",
};

export default function CommandPalette() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const list = useRef(null);

  useEffect(() => {
    const show = () => { setQ(""); setActive(0); setOpen(true); };
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "") || e.target?.isContentEditable;
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen((v) => { if (!v) { setQ(""); setActive(0); } return !v; }); }
      else if (e.key === "/" && !typing) { e.preventDefault(); show(); }
    };
    window.addEventListener(EVENT, show);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener(EVENT, show); window.removeEventListener("keydown", onKey); };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => input.current?.focus(), 20);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { clearTimeout(t); document.body.style.overflow = prev; };
  }, [open]);

  // Filter, keeping the sidebar's groups. Every word typed must match the label, group or aliases.
  const groups = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return NAV_GROUPS.map((g) => ({
      title: g.title || "Overview",
      items: g.items.filter((it) => {
        if (!words.length) return true;
        const hay = `${it.label} ${g.title || ""} ${ALIASES[it.to] || ""}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      }),
    })).filter((g) => g.items.length);
  }, [q]);
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => {
    list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;
  const go = (it) => { setOpen(false); if (it) navigate(it.to); };
  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(flat.length - 1, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); go(flat[active]); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
  };

  let n = -1;
  return (
    <div className="tv-cmd" role="dialog" aria-modal="true" aria-label="Go to a page">
      <div className="tv-cmd-backdrop" onClick={() => setOpen(false)} />
      <div className="tv-cmd-panel">
        <label className="tv-cmd-input">
          <Search className="w-[18px] h-[18px] text-neutral-500 shrink-0" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKeyDown} placeholder="Where to? Try “deposit” or “copy trading”"
            role="combobox" aria-expanded="true" aria-controls="tv-cmd-list" aria-activedescendant={flat[active] ? `tv-cmd-${active}` : undefined} />
          <span className="tv-kbd">Esc</span>
        </label>
        <div ref={list} id="tv-cmd-list" role="listbox" className="tv-cmd-list">
          {groups.map((g) => (
            <div key={g.title} role="group" aria-label={g.title}>
              <p className="tv-cmd-group">{g.title}</p>
              {g.items.map((it) => {
                n += 1;
                const i = n;
                return (
                  <button key={it.to} id={`tv-cmd-${i}`} data-i={i} type="button" role="option" aria-selected={i === active}
                    className={`tv-cmd-item ${i === active ? "is-active" : ""}`} onMouseMove={() => setActive(i)} onClick={() => go(it)}>
                    <span className="tv-side-ico"><it.icon className="w-[15px] h-[15px]" strokeWidth={1.9} /></span>
                    <span className="flex-1 truncate">{it.label}</span>
                    {i === active && <CornerDownLeft className="w-3.5 h-3.5 opacity-60" />}
                  </button>
                );
              })}
            </div>
          ))}
          {!flat.length && <p className="px-4 py-10 text-center text-[13px] text-neutral-500">No page matches “{q}”.</p>}
        </div>
        <div className="tv-cmd-foot">
          <span className="flex items-center gap-1"><ArrowUp className="w-3 h-3" /><ArrowDown className="w-3 h-3" />Move</span>
          <span className="flex items-center gap-1"><CornerDownLeft className="w-3 h-3" />Open</span>
          <span className="ml-auto">{isMac ? "⌘" : "Ctrl"} K to toggle</span>
        </div>
      </div>
    </div>
  );
}
