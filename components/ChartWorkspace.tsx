"use client";
import { useEffect, useMemo, useState } from "react";
import LightweightPriceChart from "./LightweightPriceChart";
import { ChartState,ChartPatch,Point,Kind,Annotation,FRAMES,demoCandles } from "@/lib/chart-demo";

const colors: Record<Kind,string>={support:"#20cfa5",resistance:"#f6ae6e",trend:"#88a6ff",buy:"#2bdaa5",sell:"#f87989"};
const labels: Record<Kind,string>={support:"Support",resistance:"Resistance",trend:"Trendline",buy:"BUY",sell:"SELL"};
type DrawMode="none"|"support"|"resistance"|"trend";
function fmt(n:number){return n.toFixed(2);}
function clamp(n:number,a:number,b:number){return Math.min(b,Math.max(a,n));}

export default function ChartWorkspace({state,canEdit,saving,onChange,syncLabel,preview=false}:{
 state:ChartState;canEdit:boolean;saving:boolean;onChange:(patch:ChartPatch)=>void;syncLabel:string;preview?:boolean
}) {
 const [mode,setMode]=useState<DrawMode>("none");
 const [first,setFirst]=useState<Point|null>(null);
 const [hover,setHover]=useState<Point|null>(null);
 const all=demoCandles(state.timeframe);
 const end=state.bar_index-state.bar_offset;
 const start=end-state.visible_count+1;
 const annotations=useMemo(()=>state.annotations.filter(a=>a.frame===state.timeframe),[state.annotations,state.timeframe]);
 const activeBar=all[hover && hover.index>=start && hover.index<=end?hover.index:end];
 const latest=all[state.bar_index];
 const activeSignal=annotations.filter(a=>a.kind==="buy"||a.kind==="sell").at(-1);
 useEffect(()=>{setFirst(null);setHover(null);setMode("none");},[state.timeframe]);
 function add(kind:Kind,a:Point,b?:Point){
   if(!canEdit||saving||state.annotations.length>=40)return;
   const item:Annotation={id:crypto.randomUUID(),kind,frame:state.timeframe,a,...(b?{b}:{})};
   onChange({annotations:[...state.annotations,item]});
 }
 function chartClick(p:Point){
   if(!canEdit||saving||mode==="none")return;
   if(mode==="trend"){
     if(!first){setFirst(p);return;}
     if(first.index===p.index)return;
     add("trend",first,p);
   } else add(mode,p);
   setFirst(null);setMode("none");
 }
 function zoom(delta:number){
   const n=clamp(state.visible_count+delta,20,100);
   onChange({visible_count:n,bar_offset:Math.min(state.bar_offset,state.bar_index-n+1)});
 }
 function pan(delta:number){onChange({bar_offset:clamp(state.bar_offset+delta,0,Math.min(80,state.bar_index-state.visible_count+1))});}
 const blocked=!canEdit||saving;
 const full=state.annotations.length>=40;
 return <section className="chart-shell">
   <div className="chart-top">
     <div><div className="chart-kicker">TRADE ROOM / PRACTICE</div><h2>DEMO <span>· {state.timeframe}</span></h2><p>Synthetic candles · not real market prices</p></div>
     <div className="chart-status"><span className={"room-pill "+(state.is_live&&!preview?"room-live":"")}>{preview?"LOCAL PREVIEW":state.is_live?"● LIVE SESSION":"● OFFLINE"}</span><small>{syncLabel}</small></div>
   </div>
   <div className="chart-stats">
     <div><small>OPEN</small><strong>{fmt(activeBar.open)}</strong></div><div><small>HIGH</small><strong>{fmt(activeBar.high)}</strong></div><div><small>LOW</small><strong>{fmt(activeBar.low)}</strong></div><div><small>CLOSE</small><strong className={activeBar.close>=activeBar.open?"up":"down"}>{fmt(activeBar.close)}</strong></div>
     <div className="chart-signal"><small>LAST DEMO MARKER</small><strong style={{color:activeSignal?colors[activeSignal.kind]:"var(--muted)"}}>{activeSignal?labels[activeSignal.kind]+" · "+fmt(activeSignal.a.price):"—"}</strong></div>
   </div>
   {canEdit?<div className="chart-controls">
     <div className="chart-control-group">{FRAMES.map(frame=><button key={frame} disabled={blocked||state.timeframe===frame} className={"chart-button "+(state.timeframe===frame?"selected":"")} onClick={()=>{setMode("none");setFirst(null);onChange({timeframe:frame,bar_offset:0});}}>{frame}</button>)}</div>
     <div className="chart-control-group">
       <button className="chart-button" title="Zoom in" disabled={blocked||state.visible_count<=20} onClick={()=>zoom(-10)}>Zoom +</button>
       <button className="chart-button" title="Zoom out" disabled={blocked||state.visible_count>=100} onClick={()=>zoom(10)}>Zoom −</button>
       <button className="chart-button" disabled={blocked||state.bar_offset>=Math.min(80,state.bar_index-state.visible_count+1)} onClick={()=>pan(10)}>← Older</button>
       <button className="chart-button" disabled={blocked||state.bar_offset===0} onClick={()=>pan(-10)}>Newer →</button>
       <button className="chart-button" disabled={blocked||state.bar_index>=239} onClick={()=>onChange({bar_index:state.bar_index+1,bar_offset:0})}>Next candle</button>
     </div>
     <div className="chart-control-group"><button className={"chart-button "+(state.is_live?"end-session":"start-session")} disabled={blocked} onClick={()=>onChange({is_live:!state.is_live})}>{state.is_live?"End session":"Start session"}</button></div>
   </div>:<div className="chart-viewer-note">{state.is_live?"Following educator · View-only":"Last saved chart · Waiting for educator"}</div>}
   <div className="chart-layout">
     {canEdit&&<aside className="chart-tools">
       <div className="chart-tool-title">DRAW</div>
       {(["support","resistance","trend"] as const).map(kind=><button key={kind} disabled={blocked||full} className={"draw-tool "+(mode===kind?"active":"")} onClick={()=>{setFirst(null);setMode(mode===kind?"none":kind);}}><span style={{color:colors[kind]}}>{kind==="trend"?"↗":"―"}</span>{labels[kind]}</button>)}
       {mode!=="none"&&<button className="draw-tool" onClick={()=>{setMode("none");setFirst(null);}}>Cancel drawing</button>}
       <div className="chart-tool-title">MARKERS</div>
       <button className="signal-tool buy" disabled={blocked||full} onClick={()=>add("buy",{index:state.bar_index,price:Math.round(latest.close*100)/100})}>BUY</button>
       <button className="signal-tool sell" disabled={blocked||full} onClick={()=>add("sell",{index:state.bar_index,price:Math.round(latest.close*100)/100})}>SELL</button>
       <button className="draw-tool" disabled={blocked||annotations.length===0} onClick={()=>onChange({annotations:state.annotations.filter(a=>a.frame!==state.timeframe)})}>Clear this timeframe</button>
       {full&&<small>40 drawing limit. Clear a timeframe to add more.</small>}
     </aside>}
     <div className="chart-main">
       {canEdit&&<div className="chart-hint">{mode==="trend"?(first?"Click a different candle for the second trendline point":"Click the first trendline point"):mode!=="none"?"Click the chart to place "+labels[mode].toLowerCase():"Select a drawing tool or mark the latest demo candle."}</div>}
       <LightweightPriceChart frame={state.timeframe} start={start} end={end}
         annotations={annotations} first={first} hover={hover} drawing={canEdit&&!saving&&mode!=="none"}
         onPoint={chartClick} onHover={setHover}/>
       <div className="chart-foot"><span>{state.visible_count} candles · Bar {end+1} of 240</span><span>{saving?"Saving…":canEdit?"Educator controls":"Student view"}</span> <a className="chart-attribution" href="https://www.tradingview.com/" target="_blank" rel="noreferrer">Lightweight Charts™ · © 2026 TradingView, Inc.</a></div>
     </div>
   </div>
   <div className="chart-disclaimer">Educational simulation only. BUY/SELL markers are annotations, not real trade recommendations or executed orders.</div>
 </section>;
}

