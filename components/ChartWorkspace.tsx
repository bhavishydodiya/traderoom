"use client";
import { useEffect, useId, useMemo, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { ChartState,ChartPatch,Point,Kind,Annotation,FRAMES,demoCandles } from "@/lib/chart-demo";

const W=1000,H=510,L=22,R=900,T=30,B=454;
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
 const clip=useId();
 const all=demoCandles(state.timeframe);
 const end=state.bar_index-state.bar_offset;
 const start=end-state.visible_count+1;
 const visible=all.slice(start,end+1);
 const [low,high]=useMemo(()=>{
   const cs=demoCandles(state.timeframe).slice(start,end+1);
   const lo=Math.min(...cs.map(c=>c.low)), hi=Math.max(...cs.map(c=>c.high));
   const padding=Math.max(.5,(hi-lo)*.13); return [lo-padding,hi+padding];
 },[state.timeframe,start,end]);
 const step=(R-L)/state.visible_count;
 const x=(i:number)=>L+(i-start+.5)*step;
 const y=(price:number)=>B-(price-low)/(high-low)*(B-T);
 const annotations=state.annotations.filter(a=>a.frame===state.timeframe);
 const activeBar=all[hover?.index??end];
 const latest=all[state.bar_index];
 const activeSignal=annotations.filter(a=>a.kind==="buy"||a.kind==="sell").at(-1);
 useEffect(()=>{setFirst(null);setHover(null);setMode("none");},[state.timeframe]);
 function point(e:MouseEvent<SVGSVGElement>|PointerEvent<SVGSVGElement>):Point|null {
   const svg=e.currentTarget, matrix=svg.getScreenCTM(); if(!matrix)return null;
   const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
   if(p.x<L||p.x>R||p.y<T||p.y>B)return null;
   return {index:clamp(Math.floor((p.x-L)/step)+start,start,end),price:Math.round((low+(B-p.y)/(B-T)*(high-low))*100)/100};
 }
 function add(kind:Kind,a:Point,b?:Point){
   if(!canEdit||saving||state.annotations.length>=40)return;
   const item:Annotation={id:crypto.randomUUID(),kind,frame:state.timeframe,a,...(b?{b}:{})};
   onChange({annotations:[...state.annotations,item]});
 }
 function chartClick(e:MouseEvent<SVGSVGElement>){
   if(!canEdit||saving||mode==="none")return;
   const p=point(e);if(!p)return;
   if(mode==="trend"){if(!first){setFirst(p);return;} add("trend",first,p);}
   else add(mode,p);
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
       {canEdit&&<div className="chart-hint">{mode==="trend"?(first?"Click the second trendline point":"Click the first trendline point"):mode!=="none"?"Click the chart to place "+labels[mode].toLowerCase():"Select a drawing tool or mark the latest demo candle."}</div>}
       <div className="chart-scroll">
       <svg className={"price-chart "+(canEdit&&mode!=="none"?"drawing":"")} viewBox={"0 0 "+W+" "+H} role="img" aria-label="Synthetic candlestick price chart with synchronized chart markings" onClick={chartClick} onPointerMove={e=>setHover(point(e))} onPointerLeave={()=>setHover(null)}>
         <defs><clipPath id={clip}><rect x={L} y={T} width={R-L} height={B-T}/></clipPath></defs>
         <rect width={W} height={H} fill="#0d1525"/>
         {Array.from({length:7},(_,i)=>{const price=low+(high-low)*i/6;return <g key={i}><line x1={L} x2={R} y1={y(price)} y2={y(price)} stroke="#25344d"/><text x={R+10} y={y(price)+4} fill="#a2b0c8" fontSize="13">{fmt(price)}</text></g>;})}
         {Array.from({length:7},(_,i)=>{const ix=Math.round(start+(end-start)*i/6);return <g key={i}><line x1={x(ix)} x2={x(ix)} y1={T} y2={B} stroke="#223049"/><text x={x(ix)} y={B+25} textAnchor="middle" fontSize="12" fill="#92a2bd">#{ix+1}</text></g>;})}
         <g clipPath={"url(#"+clip+")"}>
           {visible.map((c,i)=>{const ix=start+i,col=c.close>=c.open?"#29c79c":"#e7687c";return <g key={ix}><line x1={x(ix)} x2={x(ix)} y1={y(c.high)} y2={y(c.low)} stroke={col} strokeWidth="1.4"/><rect x={x(ix)-step*.3} width={step*.6} y={Math.min(y(c.open),y(c.close))} height={Math.max(1.5,Math.abs(y(c.open)-y(c.close)))} fill={col} rx=".7"/></g>;})}
           {annotations.map(a=>{
             const col=colors[a.kind];
             if(a.kind==="support"||a.kind==="resistance") return <g key={a.id}><line x1={L} x2={R} y1={y(a.a.price)} y2={y(a.a.price)} stroke={col} strokeWidth="1.5" strokeDasharray="6 4"/><rect x={L+4} y={y(a.a.price)-22} width="145" height="20" rx="4" fill="#162638"/><text x={L+11} y={y(a.a.price)-7} fill={col} fontSize="12">{labels[a.kind]} {fmt(a.a.price)}</text></g>;
             if(a.kind==="trend"&&a.b) return <g key={a.id}><line x1={x(a.a.index)} y1={y(a.a.price)} x2={x(a.b.index)} y2={y(a.b.price)} stroke={col} strokeWidth="2.5"/><circle cx={x(a.a.index)} cy={y(a.a.price)} r="3" fill={col}/><circle cx={x(a.b.index)} cy={y(a.b.price)} r="3" fill={col}/></g>;
             return <g key={a.id}><circle cx={x(a.a.index)} cy={y(a.a.price)} r="4" fill={col}/><line x1={x(a.a.index)} x2={x(a.a.index)} y1={y(a.a.price)} y2={y(a.a.price)+(a.kind==="buy"?-25:25)} stroke={col}/><rect x={x(a.a.index)-24} y={y(a.a.price)+(a.kind==="buy"?-45:25)} width="48" height="21" rx="4" fill={col}/><text x={x(a.a.index)} y={y(a.a.price)+(a.kind==="buy"?-30:40)} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#071721">{labels[a.kind]}</text></g>;
           })}
           <line x1={L} x2={R} y1={y(all[end].close)} y2={y(all[end].close)} stroke="#8499c0" strokeWidth="1" strokeDasharray="3 6"/>
           {first&&<circle cx={x(first.index)} cy={y(first.price)} r="5" stroke="#88a6ff" fill="none" strokeWidth="2"/>}
           {first&&hover&&<line x1={x(first.index)} y1={y(first.price)} x2={x(hover.index)} y2={y(hover.price)} stroke="#88a6ff" strokeDasharray="4 5"/>}
           {hover&&<g><line x1={x(hover.index)} x2={x(hover.index)} y1={T} y2={B} stroke="#73829e" strokeDasharray="4 5"/><line x1={L} x2={R} y1={y(hover.price)} y2={y(hover.price)} stroke="#73829e" strokeDasharray="4 5"/></g>}
         </g>
         <rect x={R+1} y={y(all[end].close)-10} width="75" height="20" rx="4" fill="#586d9a"/><text x={R+38} y={y(all[end].close)+4} textAnchor="middle" fill="#fff" fontSize="13">{fmt(all[end].close)}</text>
         <text x={L} y={H-9} fontSize="11" fill="#7486a5">DEMO SERIES · BAR NUMBER</text>
       </svg></div>
       <div className="chart-foot"><span>{state.visible_count} candles · Bar {end+1} of 240</span><span>{saving?"Saving…":canEdit?"Educator controls":"Student view"}</span></div>
     </div>
   </div>
   <div className="chart-disclaimer">Educational simulation only. BUY/SELL markers are annotations, not real trade recommendations or executed orders.</div>
 </section>;
}
