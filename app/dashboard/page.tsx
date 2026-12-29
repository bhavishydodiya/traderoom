 "use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { createClient } from "@/lib/supabase";

export default function Dashboard(){
  const [email,setEmail]=useState(""); const [name,setName]=useState("Trader"); const [role,setRole]=useState("student"); const [loading,setLoading]=useState(true);
  useEffect(()=>{(async()=>{try{const supabase=createClient();const {data:{user}}=await supabase.auth.getUser();
    if(!user){window.location.href="/login";return;}setEmail(user.email??"");setName(user.user_metadata?.full_name??"Trader");setRole(user.user_metadata?.role??"student");
  }catch{window.location.href="/login";}finally{setLoading(false);}})();},[]);
  async function logout(){const supabase=createClient();await supabase.auth.signOut();window.location.href="/";}
  if(loading)return <main className="authWrap">Loading dashboard...</main>;
  return <main className="dash"><header className="dashNav"><Link className="brand" href="/"><span className="logo">T</span> TradeRoom</Link><button className="btn ghost small" onClick={logout}>Logout</button></header>
    <section className="dashContent"><div className="eyebrow">{role.toUpperCase()} WORKSPACE</div><h1>સ્વાગત છે, {name} 👋</h1><p className="muted">તમારું TradeRoom account સફળતાપૂર્વક Login થયું છે.</p>
      <div className="dashGrid"><article className="dashTile"><span>👥</span><h3>My Teams</h3><p>તમારી joined educator teams અહીં દેખાશે.</p></article><article className="dashTile"><span>📈</span><h3>Live Chart Room</h3><p>Live synchronized charts આગળના તબક્કામાં જોડાશે.</p></article><article className="dashTile"><span>⏱️</span><h3>3-Day Trial</h3><p>દરેક educator/team માટે અલગ trial policy.</p></article><article className="dashTile"><span>💳</span><h3>Membership</h3><p>Payments અને membership management આગળ ઉમેરાશે.</p></article></div>
      <div className="accountBox"><b>Account details</b><p>Email: {email}</p><p>Role: {role}</p><small>આ પ્રારંભિક MVP છે. Role હજી signup metadata માં છે; production પહેલાં server-side role permissions અને RLS policies લાગુ કરવી જરૂરી છે.</small></div>
    </section>
  </main>;
}
