 "use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase";

export default function Signup() {
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [role,setRole]=useState("student"); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");
    try { const supabase=createClient(); const {data,error}=await supabase.auth.signUp({
      email,password,options:{data:{full_name:name.trim(),role},emailRedirectTo:window.location.origin}
    }); if(error) throw error;
      setMessage(data.session?"Account created. Opening dashboard...":"Confirmation માટે inbox ચેક કરો. Email verify થયા પછી Login કરો.");
      if(data.session) window.location.href="/dashboard";
    } catch(err){setMessage(err instanceof Error?err.message:"Signup failed");} finally{setBusy(false);}
  }
  return <main className="authWrap"><form className="authCard" onSubmit={submit}>
    <Link className="brand" href="/"><span className="logo">T</span> TradeRoom</Link><h1>Create account</h1><p>Student અથવા Educator તરીકે જોડાઓ.</p>
    <label>Full name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="તમારું નામ"/></label>
    <label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
    <label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="ઓછામાં ઓછા 8 characters"/></label>
    <label>Account type<select value={role} onChange={e=>setRole(e.target.value)}><option value="student">Student</option><option value="educator">Educator</option></select></label>
    {message&&<div className="message">{message}</div>}<button className="btn full" disabled={busy}>{busy?"Creating...":"Create account"}</button>
    <div className="authFoot">પહેલેથી account છે? <Link href="/login">Login</Link></div>
  </form></main>;
}
