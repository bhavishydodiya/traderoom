"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect,useRef,useState } from "react";
import { createClient } from "@/lib/supabase";
import ChartWorkspace from "@/components/ChartWorkspace";
import { ChartState,ChartPatch,ROOM_COLUMNS,normalizeRoom } from "@/lib/chart-demo";

type TeamInfo={id:string;name:string;educator_id:string};
export default function RoomPage(){
 const params=useParams<{teamId:string}>();
 const teamId=params.teamId;
 const [team,setTeam]=useState<TeamInfo|null>(null);
 const [owner,setOwner]=useState(false);
 const [room,setRoom]=useState<ChartState|null>(null);
 const [loading,setLoading]=useState(true);
 const [connected,setConnected]=useState(false);
 const [saving,setSaving]=useState(false);
 const [message,setMessage]=useState("");
 const [denied,setDenied]=useState(false);
 const latest=useRef<ChartState|null>(null);
 const locked=useRef(false);
 const reload=useRef<()=>Promise<void>>(async()=>{});
 const allowed=useRef(false);
 const applyRow=useRef((row:ChartState)=>{
   if(row.team_id!==teamId)return;
   const normalized=normalizeRoom(row);
   if(!latest.current||normalized.revision>=latest.current.revision){latest.current=normalized;setRoom(normalized);}
 });
 useEffect(()=>{
   let disposed=false,timer:ReturnType<typeof setInterval>|undefined;
   let channel:ReturnType<ReturnType<typeof createClient>["channel"]>|undefined;
   let supabase:ReturnType<typeof createClient>|undefined;
   latest.current=null;allowed.current=false;setRoom(null);setLoading(true);setDenied(false);setConnected(false);setMessage("");
   const adopt=(row:ChartState)=>{
     if(disposed||row.team_id!==teamId||!allowed.current)return;
     const value=normalizeRoom(row);
     if(!latest.current||value.revision>=latest.current.revision){latest.current=value;setRoom(value);}
   };
   applyRow.current=adopt;
   async function refresh(){
     if(!supabase||disposed)return;
     const {data,error}=await supabase.from("chart_rooms").select(ROOM_COLUMNS).eq("team_id",teamId).maybeSingle();
     if(disposed)return;
     if(error){setMessage("Could not refresh the chart. Retrying…");return;}
     if(!data){allowed.current=false;latest.current=null;setRoom(null);setDenied(true);return;}
     allowed.current=true;setDenied(false);adopt(data as ChartState);
   }
   reload.current=refresh;
   async function init(){
     try{
       if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(teamId)){setDenied(true);return;}
       supabase=createClient();
       const {data:{user}}=await supabase.auth.getUser();
       if(disposed)return;
       if(!user){window.location.replace("/login");return;}
       const teamResult=await supabase.from("teams").select("id,name,educator_id").eq("id",teamId).maybeSingle();
       if(disposed)return;
       if(teamResult.error)throw teamResult.error;
       if(!teamResult.data){setDenied(true);return;}
       const info=teamResult.data as TeamInfo;
       setTeam(info);setOwner(info.educator_id===user.id);
       await refresh();
       if(disposed||!allowed.current)return;
       channel=supabase.channel("chart-room:"+teamId)
         .on("postgres_changes",{event:"UPDATE",schema:"public",table:"chart_rooms",filter:"team_id=eq."+teamId},payload=>{
           adopt(payload.new as ChartState);
         }).subscribe(status=>{
           if(disposed)return;
           setConnected(status==="SUBSCRIBED");
           if(status==="SUBSCRIBED")void refresh();
         });
       // The durable snapshot also catches missed events and revokes access after leaving a team.
       timer=setInterval(()=>{void refresh();},10000);
     }catch(err){if(!disposed)setMessage((err as {message?:string})?.message??"Could not open room.");}
     finally{if(!disposed)setLoading(false);}
   }
   void init();
   return ()=>{disposed=true;allowed.current=false;if(timer)clearInterval(timer);if(supabase&&channel)void supabase.removeChannel(channel);};
 },[teamId]);

 async function save(patch:ChartPatch){
   const current=latest.current;
   if(!owner||!current||!allowed.current||locked.current)return;
   locked.current=true;setSaving(true);setMessage("");
   try{
     const {data,error}=await createClient().from("chart_rooms").update(patch).eq("team_id",teamId)
       .eq("revision",current.revision).select(ROOM_COLUMNS).maybeSingle();
     if(error)throw error;
     if(!data){await reload.current();setMessage("Room changed in another tab or access was removed. Try again.");return;}
     applyRow.current(data as ChartState);
   }catch(err){setMessage((err as {message?:string})?.message??"Could not save the chart.");}
   finally{locked.current=false;setSaving(false);}
 }
 return <main className="room-page">
   <header className="room-nav"><Link className="brand" href="/dashboard"><span className="logo">T</span> TradeRoom</Link><Link className="btn ghost small" href="/dashboard">← My teams</Link></header>
   {loading?<div className="room-empty">Loading Chart Room…</div>:denied?<div className="room-empty"><h2>Room unavailable</h2><p>Only the team owner and joined students can access this chart.</p><Link className="btn" href="/dashboard">Back to teams</Link></div>:!room||!team?<div className="room-empty"><h2>Could not open chart</h2><p>{message||"Refresh to try again."}</p><button className="btn" onClick={()=>window.location.reload()}>Retry</button></div>:<>
     <div className="room-heading"><div><div className="eyebrow">{owner?"EDUCATOR WORKSPACE":"STUDENT WORKSPACE"}</div><h1>{team.name}</h1></div><p>{owner?"Share this room with your joined students.":"Follow your educator's chart."}</p></div>
     {message&&<div className="message errorMessage" role="alert">{message}</div>}
     <ChartWorkspace state={room} canEdit={owner} saving={saving} onChange={patch=>{void save(patch);}} syncLabel={connected?"Realtime connected":"Reconnecting · saved snapshot"}/>
   </>}
 </main>;
}
