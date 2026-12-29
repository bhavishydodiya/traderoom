"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import styles from "./widget-sync.module.css";

const instruments = [
  { key: "NSE:NIFTY", title: "NIFTY 50", href: "https://www.tradingview.com/symbols/NSE-NIFTY/" },
  { key: "NSE:BANKNIFTY", title: "BANK NIFTY", href: "https://www.tradingview.com/symbols/NSE-BANKNIFTY/" },
  { key: "FX:EURUSD", title: "EUR/USD — control test only", href: "https://www.tradingview.com/symbols/EURUSD/" },
] as const;
type Instrument = typeof instruments[number];
type Point = { x: number; y: number };
type Shape = { type: "horizontal" | "trend"; a: Point; b: Point };
type Mode = Shape["type"];

function Widget({ instrument, interval }: { instrument: Instrument; interval: string }) {
  const anchor = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const element = anchor.current;
    if (!element) return;
    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.text = JSON.stringify({
      autosize: true, symbol: instrument.key, interval, timezone: "Asia/Kolkata",
      theme: "dark", style: "1", locale: "en", hide_side_toolbar: true,
      hide_top_toolbar: false, allow_symbol_change: false, withdateranges: false,
      calendar: false, details: false, hotlist: false, save_image: false,
      support_host: "https://www.tradingview.com"
    });
    script.onerror = () => setError(true);
    element.appendChild(script);
    return () => { script.onerror = null; script.remove(); };
  }, [instrument.key, interval]);

  return (
    <div ref={anchor} className={"tradingview-widget-container " + styles.widget}>
      <div className="tradingview-widget-container__widget" style={{width:"100%",height:"calc(100% - 30px)"}} />
      <div className={"tradingview-widget-copyright " + styles.credit}>
        <a href={instrument.href} rel="noopener nofollow noreferrer" target="_blank">{instrument.title}</a>
        <span> by TradingView</span>
      </div>
      {error && <div className={styles.widgetError} role="alert">Widget script did not load.</div>}
    </div>
  );
}

function DrawingPanel({ title, editable, instrument, interval, shapes, draft, mode, onStart, onMove, onEnd, onCancel, unlocked, refresh }: {
  title: string; editable: boolean; instrument: Instrument; interval: string; shapes: Shape[]; draft: Shape | null;
  mode: Mode; onStart?: (point: Point) => void; onMove?: (point: Point) => void; onEnd?: (point: Point) => void; onCancel?: () => void;
  unlocked: boolean; refresh: number;
}) {
  const pointer = useRef<number | null>(null);
  const mapPoint = (event: PointerEvent<SVGSVGElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const clamp = (n: number) => Math.max(0, Math.min(1000, n));
    return { x: clamp((event.clientX - bounds.left) / bounds.width * 1000), y: clamp((event.clientY - bounds.top) / bounds.height * 1000) };
  };
  return (
    <section className={styles.panel}>
      <header className={styles.panelHeader}>
        <div><strong>{title}</strong><small>{editable ? "Drawing controls" : "Read-only preview"}</small></div>
        <span className={styles.counter} aria-live="polite">{shapes.length} {shapes.length === 1 ? "drawing" : "drawings"}</span>
      </header>
      <div className={styles.chart}>
        <Widget key={instrument.key + interval + refresh} instrument={instrument} interval={interval} />
        {(!editable || !unlocked) && <div className={styles.lock} aria-hidden="true" />}
        <svg
          className={styles.overlay}
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          style={{ pointerEvents: editable && !unlocked ? "auto" : "none", cursor: editable && !unlocked ? "crosshair" : "default" }}
          role="img" aria-label={title + " drawing overlay"}
          onPointerDown={e => {
            if (!editable || unlocked || e.button !== 0) return;
            e.preventDefault();
            pointer.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            onStart?.(mapPoint(e));
          }}
          onPointerMove={e => { if (pointer.current === e.pointerId) onMove?.(mapPoint(e)); }}
          onPointerUp={e => {
            if (pointer.current !== e.pointerId) return;
            pointer.current = null;
            onEnd?.(mapPoint(e));
            if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
          }}
          onPointerCancel={() => { pointer.current = null; onCancel?.(); }}
        >
          {[...shapes, ...(draft ? [draft] : [])].map((s, i) =>
            <line key={i} x1={s.type === "horizontal" ? 0 : s.a.x} x2={s.type === "horizontal" ? 1000 : s.b.x}
              y1={s.a.y} y2={s.type === "horizontal" ? s.a.y : s.b.y}
              stroke={s.type === "horizontal" ? "#f6c85b" : "#46e3bc"} strokeWidth={2.5}
              strokeDasharray={i === shapes.length ? "6 4" : undefined} vectorEffect="non-scaling-stroke" />
          )}
        </svg>
      </div>
      <div className={styles.panelFooter}>{instrument.title} · {interval === "D" ? "1D" : interval + " min"} · {editable && unlocked ? "Widget unlocked" : "Widget interaction locked"} · {mode === "horizontal" ? "Horizontal line" : "Trendline"}</div>
    </section>
  );
}

export default function WidgetSyncTest() {
  const [symbol, setSymbol] = useState<Instrument["key"]>("NSE:NIFTY");
  const [interval, setIntervalValue] = useState("15");
  const [mode, setMode] = useState<Mode>("horizontal");
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [draft, setDraft] = useState<Shape | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const active = useRef<Shape | null>(null);
  const instrument = instruments.find(i => i.key === symbol) ?? instruments[0];

  function clear() {
    active.current = null; setDraft(null); setShapes([]);
  }
  function start(p: Point) {
    if (shapes.length >= 40) return;
    const s: Shape = {type: mode, a: p, b: p};
    active.current = s;
    setDraft(s);
  }
  function move(p: Point) {
    if (active.current) { active.current = {...active.current, b:p}; setDraft(active.current); }
  }
  function end(p: Point) {
    const s = active.current;
    if (!s) return;
    active.current = null; setDraft(null);
    if (s.type === "trend" && Math.hypot(p.x - s.a.x, p.y - s.a.y) < 5) return;
    setShapes(prev => prev.length >= 40 ? prev : [...prev, {...s,b:p}]);
  }
  function addSample() {
    setShapes(prev => prev.length >= 40 ? prev : [...prev, mode === "horizontal"
      ? {type:"horizontal",a:{x:0,y:400},b:{x:1000,y:400}}
      : {type:"trend",a:{x:200,y:800},b:{x:800,y:250}}
    ]);
  }
  function resetWidgets() { active.current = null; setDraft(null); setUnlocked(false); setRefresh(n => n + 1); }

  return (
    <main className="room-page">
      <header className="room-nav">
        <Link className="brand" href="/"><span className="logo">T</span> TradeRoom</Link>
        <Link className="btn ghost small" href="/chart-demo">Original chart demo</Link>
      </header>
      <div className="room-heading">
        <div><div className="eyebrow">EXPERIMENTAL · LOCAL PREVIEW</div><h1>Widget drawing sync</h1></div>
        <p>Compare two TradingView widgets with one synchronized drawing layer. Coordinates are screen-relative, not actual price or time.</p>
      </div>
      <div className={styles.tools}>
        <div className={styles.controls}>
          <label>Market<select value={symbol} onChange={e => {setSymbol(e.target.value as Instrument["key"]); clear(); setUnlocked(false);}}>
            {instruments.map(i => <option key={i.key} value={i.key}>{i.title}</option>)}
          </select></label>
          <label>Timeframe<select value={interval} onChange={e => {setIntervalValue(e.target.value); clear(); setUnlocked(false);}}>
            {["5","15","60","D"].map(t => <option key={t} value={t}>{t === "60" ? "1 hour" : t === "D" ? "1 day" : t + " min"}</option>)}
          </select></label>
          <div className={styles.buttonGroup} aria-label="Drawing tools">
            <button type="button" className={"chart-button " + (mode === "horizontal" ? "selected" : "")} aria-pressed={mode==="horizontal"} onClick={() => {setMode("horizontal");setUnlocked(false);}}>Horizontal line</button>
            <button type="button" className={"chart-button " + (mode === "trend" ? "selected" : "")} aria-pressed={mode==="trend"} onClick={() => {setMode("trend");setUnlocked(false);}}>Trendline</button>
            <button className="chart-button" onClick={addSample} disabled={shapes.length >= 40}>Add sample</button>
            <button className="chart-button" disabled={shapes.length===0} onClick={() => setShapes(old => old.slice(0,-1))}>Undo</button>
            <button className="chart-button" disabled={!shapes.length && !draft} onClick={clear}>Clear</button>
          </div>
        </div>
        <div className={styles.secondary}>
          <span>{unlocked ? "Zoom or pan the educator widget to expose alignment drift." : "Click or drag inside the educator chart. The student overlay follows immediately."}</span>
          <button className="chart-button" aria-pressed={unlocked} onClick={() => {active.current=null;setDraft(null);setUnlocked(v => !v);}}>{unlocked ? "Lock educator widget" : "Unlock to test zoom drift"}</button>
          <button className="chart-button" onClick={resetWidgets}>Reset widget views</button>
        </div>
      </div>
      <div className={styles.grid}>
        <DrawingPanel title="Educator" editable instrument={instrument} interval={interval} shapes={shapes} draft={draft} mode={mode}
          onStart={start} onMove={move} onEnd={end} onCancel={()=>{active.current=null;setDraft(null);}} unlocked={unlocked} refresh={refresh}/>
        <DrawingPanel title="Student" editable={false} instrument={instrument} interval={interval} shapes={shapes} draft={draft} mode={mode} unlocked={false} refresh={refresh}/>
      </div>
      <p className={styles.note}>Technical test only. The two panes share local browser state, not a remote team session. TradingView supplies widget data independently and may restrict NSE symbols. Changing market or timeframe clears test drawings. Resetting views keeps the drawings. Do not interpret lines as trading levels.</p>
    </main>
  );
}
