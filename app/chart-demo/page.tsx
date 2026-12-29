"use client";
import Link from "next/link";
import { useState } from "react";
import ChartWorkspace from "@/components/ChartWorkspace";
import {ChartPatch,demoInitial} from "@/lib/chart-demo";
export default function ChartDemo(){
 const [state,setState]=useState(demoInitial);
 function update(patch:ChartPatch){setState(old=>({...old,...patch,revision:old.revision+1}));}
 return <main className="room-page">
   <header className="room-nav"><Link className="brand" href="/"><span className="logo">T</span> TradeRoom</Link><Link className="btn ghost small" href="/signup">Create account</Link></header>
   <div className="room-heading"><div><div className="eyebrow">CHART PREVIEW</div><h1>Try the educator controls</h1></div><p>This local preview uses synthetic prices. Sign in and create or join a team to use synchronized rooms.</p></div>
   <ChartWorkspace state={state} canEdit saving={false} onChange={update} syncLabel="Local only · not synchronized" preview/>
 </main>;
}
