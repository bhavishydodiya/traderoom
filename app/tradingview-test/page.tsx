"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

function validateLayoutLink(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (
      url.protocol !== "https:" ||
      !["www.tradingview.com", "tradingview.com", "in.tradingview.com"].includes(url.hostname) ||
      url.username || url.password || url.port ||
      !/^\/chart\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)
    ) return null;
    // Only retain the shared layout identifier, not arbitrary query credentials.
    return "https://www.tradingview.com" + url.pathname.replace(/\/$/, "") + "/";
  } catch {
    return null;
  }
}

export default function TradingViewEmbedTest() {
  const [input, setInput] = useState("");
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  function loadChart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valid = validateLayoutLink(input);
    if (!valid) {
      setError("Enter a valid HTTPS TradingView shared chart link (not a widget or idea).");
      return;
    }
    setError("");
    setSource(valid);
    setAttempt(n => n + 1);
  }

  function reset() {
    setSource(null);
    setInput("");
    setError("");
  }

  return (
    <main className="room-page">
      <header className="room-nav">
        <Link className="brand" href="/"><span className="logo">T</span> TradeRoom</Link>
        <Link className="btn ghost small" href="/chart-demo">Chart preview</Link>
      </header>
      <div className="room-heading">
        <div>
          <div className="eyebrow">EMBED TEST</div>
          <h1>Shared TradingView chart</h1>
        </div>
        <p>Test whether a saved educator chart can open inside TradeRoom. No live synchronization or market data is connected here.</p>
      </div>
      <section className="teamPanel">
        <form className="teamForm" onSubmit={loadChart}>
          <label htmlFor="shared-chart-link">TradingView shared chart link
            <input id="shared-chart-link" type="url" value={input} onChange={e => setInput(e.target.value)} placeholder="https://www.tradingview.com/chart/…" required autoComplete="off" />
          </label>
          <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
            <button type="submit" className="btn">Load chart in TradeRoom</button>
            {source && <>
              <a className="btn ghost" href={source} target="_blank" rel="noopener noreferrer">Open in TradingView</a>
              <button className="btn ghost" type="button" onClick={reset}>Clear test</button>
            </>}
          </div>
          {error && <p role="alert" className="message errorMessage">{error}</p>}
        </form>
        <div style={{marginTop:20,border:"1px solid var(--line)",borderRadius:12,overflow:"hidden",background:"#0d1525"}}>
          {source ? (
            <iframe key={attempt} title="TradingView shared layout embed test" src={source} referrerPolicy="no-referrer"
              style={{width:"100%",height:"clamp(480px, 70vh, 800px)",border:0,display:"block",background:"#fff"}} />
          ) : (
            <div className="emptyTeam" style={{minHeight:310,display:"grid",placeItems:"center",border:0}}>
              Paste a shared chart link to test the embedded view.
            </div>
          )}
        </div>
        <p className="muted" style={{fontSize:13,lineHeight:1.6,marginBottom:0}}>
          TradingView controls whether this layout can be embedded. If the panel is blank or blocked, use the link to open it directly.
          The test link stays in this browser's page state and is not saved to a database or included in the public source code.
        </p>
      </section>
    </main>
  );
}
