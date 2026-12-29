 "use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase";

export default function Login() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");
    try { const supabase=createClient(); const {error}=await supabase.auth.signInWithPassword({email,password});
      if(error) throw error; window.location.href="/dashboard";
    } catch(err){setMessage(err instanceof Error?err.message:"Login failed");} finally{setBusy(false);}
  }
  return <main className="authWrap"><form className="authCard" onSubmit={submit}>
    <Link className="brand" href="/"><span className="logo">T</span> TradeRoom</Link><h1>Welcome back</h1><p>તમારા એકાઉન્ટમાં Login કરો.</p>
    <label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
    <label>Password<input type="password" required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="તમારો password"/></label>
    {message&&<div className="message">{message}</div>}<button className="btn full" disabled={busy}>{busy?"Please wait...":"Login"}</button>
    <div className="authFoot">નવું એકાઉન્ટ? <Link href="/signup">Sign up</Link></div>
  </form></main>;
}
