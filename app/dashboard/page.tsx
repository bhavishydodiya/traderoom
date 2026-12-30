"use client";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

type Profile = { id: string; full_name: string; role: "student" | "educator" };
type Team = { id: string; educator_id: string; name: string; description: string; created_at: string };
type Member = { team_id: string; student_id: string; full_name?: string; joined_at?: string };

export default function Dashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [editingTeam, setEditingTeam] = useState<string | null>(null);
  const [teamName, setTeamName] = useState("");
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (!user) {
      window.location.replace("/login");
      return;
    }
    if (authError) throw authError;
    const { data: p, error: pError } = await supabase.from("profiles").select("id,full_name,role").eq("id",user.id).single();
    if (pError) throw pError;
    const account = p as Profile;
    let query = supabase.from("teams").select("id,educator_id,name,description,created_at").order("created_at",{ascending:false});
    if (account.role === "educator") query = query.eq("educator_id",account.id);
    const teamResult = await query;
    if (teamResult.error) throw teamResult.error;
    const roster: Member[] = [];
    if (account.role === "educator") {
      // Fetch all pages rather than letting the default API row cap hide a team's students.
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await supabase.rpc("owned_team_roster")
          .order("team_id").order("student_id").range(offset, offset + 499);
        if (error) throw error;
        const page = (data ?? []) as Member[];
        roster.push(...page);
        if (page.length < 500) break;
      }
    } else {
      const { data, error } = await supabase.from("team_members").select("team_id,student_id");
      if (error) throw error;
      roster.push(...((data ?? []) as Member[]));
    }
    setProfile(account);
    setTeams((teamResult.data ?? []) as Team[]);
    setMembers(roster);
  }, []);

  useEffect(() => {
    refresh().catch(err => setError(err.message ?? "Dashboard unavailable.")).finally(() => setLoading(false));
  }, [refresh]);

  async function createTeam(e: FormEvent) {
    e.preventDefault();
    if (!profile || profile.role !== "educator" || !name.trim() || busy) return;
    setBusy("create"); setError(""); setNotice("");
    try {
      const { error: err } = await createClient().from("teams").insert({educator_id: profile.id, name: name.trim(), description: description.trim()});
      if (err) throw err;
      setName(""); setDescription("");
      setNotice("Team created successfully.");
      await refresh();
    } catch (err) { setError(err instanceof Error ? err.message : String((err as {message?:string})?.message ?? "Could not create team.")); }
    finally { setBusy(""); }
  }

  async function changeTeam(team: Team, join: boolean) {
    if (!profile || profile.role !== "student" || busy) return;
    setBusy(team.id); setError(""); setNotice("");
    try {
      const supabase = createClient();
      const { error: err } = join
        ? await supabase.from("team_members").insert({team_id: team.id,student_id:profile.id})
        : await supabase.from("team_members").delete().eq("team_id",team.id).eq("student_id",profile.id);
      if (err) throw err;
      setNotice(join ? "Joined " + team.name : "Left " + team.name);
      await refresh();
    } catch (err) { setError(err instanceof Error ? err.message : String((err as {message?:string})?.message ?? "Could not update team.")); }
    finally { setBusy(""); }
  }

  async function saveProfileName(e: FormEvent) {
    e.preventDefault();
    const nextName = profileName.trim();
    if (!profile || !nextName || nextName.length > 100 || busy) return;
    setBusy("profile"); setError(""); setNotice("");
    try {
      const { data, error: err } = await createClient().from("profiles")
        .update({full_name: nextName}).eq("id",profile.id).select("id,full_name,role").single();
      if (err) throw err;
      setProfile(data as Profile);
      setEditingProfile(false);
      setNotice("Profile name updated.");
    } catch (err) { setError((err as {message?:string})?.message ?? "Could not update profile name."); }
    finally { setBusy(""); }
  }

  async function saveTeamName(e: FormEvent, team: Team) {
    e.preventDefault();
    const nextName = teamName.trim();
    if (!profile || profile.role !== "educator" || profile.id !== team.educator_id ||
        !nextName || nextName.length > 100 || busy) return;
    setBusy("rename-" + team.id); setError(""); setNotice("");
    try {
      const { data, error: err } = await createClient().from("teams")
        .update({name: nextName}).eq("id",team.id).eq("educator_id",profile.id)
        .select("id,educator_id,name,description,created_at").single();
      if (err) throw err;
      setTeams(current => current.map(item => item.id === team.id ? data as Team : item));
      setEditingTeam(null);
      setNotice("Team name updated.");
    } catch (err) { setError((err as {message?:string})?.message ?? "Could not rename team."); }
    finally { setBusy(""); }
  }

  async function refreshDashboard() {
    if (busy) return;
    setBusy("refresh"); setError("");
    try { await refresh(); }
    catch (err) { setError((err as {message?:string})?.message ?? "Refresh failed."); }
    finally { setBusy(""); }
  }

  async function logout() {
    try { const {error:err}=await createClient().auth.signOut(); if(err) throw err; window.location.replace("/"); }
    catch(err){setError(err instanceof Error?err.message:"Logout failed.");}
  }

  if (loading) return <main className="authWrap">Loading dashboard...</main>;
  if (!profile) return <main className="authWrap"><div className="authCard"><h1>Dashboard unavailable</h1><p>{error || "Please sign in."}</p><Link className="btn" href="/login">Sign in</Link></div></main>;
  const educator = profile.role === "educator";
  const joined = new Set(members.map(member => member.team_id));
  const myTeams = educator ? teams : teams.filter(team => joined.has(team.id));
  const available = educator ? [] : teams.filter(team => !joined.has(team.id));

  const card = (team: Team, isJoined: boolean) => {
    const roster = educator ? members.filter(member => member.team_id === team.id) : [];
    const isExpanded = educator && expandedTeam === team.id;
    const isEditing = educator && editingTeam === team.id;
    return <article className="teamCardGroup" key={team.id}>
      <div className="teamCard">
        <div className="teamMark">{team.name.trim().slice(0,2).toUpperCase()}</div>
        <div className="teamInfo"><h3>{team.name}</h3><p>{team.description || "Trading education team"}</p>
        {educator ? <small>{roster.length} {roster.length === 1 ? "student" : "students"} joined</small> : isJoined ? <small className="joinedText">Joined</small> : null}</div>
        {isJoined && <Link className="btn small" href={"/room/"+team.id}>{educator?"Open chart":"View chart"}</Link>}
        {!educator && <button type="button" className={"btn small" + (isJoined ? " ghost" : "")} disabled={!!busy} onClick={()=>changeTeam(team,!isJoined)}>{busy===team.id?"Please wait…":isJoined?"Leave":"Join team"}</button>}
      </div>
      {educator && <div className="teamManagement">
        <div className="teamManageActions">
          <button type="button" className="btn ghost small" aria-expanded={isExpanded} onClick={()=>setExpandedTeam(isExpanded ? null : team.id)}>{isExpanded ? "Hide members" : "View members"}</button>
          <button type="button" className="btn ghost small" disabled={!!busy} aria-expanded={isEditing} onClick={()=>{setEditingTeam(isEditing ? null : team.id);setTeamName(team.name);}}>{isEditing ? "Cancel rename" : "Rename team"}</button>
        </div>
        {isEditing && <form className="teamForm nameEditor" onSubmit={e=>saveTeamName(e,team)}>
          <label>New team name<input required maxLength={100} value={teamName} onChange={e=>setTeamName(e.target.value)} autoFocus/></label>
          <div className="nameEditorActions"><button className="btn small" disabled={!!busy || !teamName.trim() || teamName.trim() === team.name}>{busy==="rename-"+team.id?"Saving…":"Save name"}</button>
          <button type="button" className="btn ghost small" disabled={!!busy} onClick={()=>setEditingTeam(null)}>Cancel</button></div>
        </form>}
        {isExpanded && <section className="memberRoster" aria-label={team.name+" members"}>
          <div className="sectionHead"><h4>Team members ({roster.length})</h4><button type="button" className="btn ghost small" disabled={!!busy} onClick={refreshDashboard}>{busy==="refresh"?"Loading…":"Refresh"}</button></div>
          {roster.length ? <ul className="memberList">{roster.map(member=><li key={member.student_id}>
            <span className="memberAvatar" aria-hidden="true">{(member.full_name || "Student").trim().slice(0,2).toUpperCase()}</span>
            <span><strong>{member.full_name || "Student"}</strong>{member.joined_at && <small>Joined {new Date(member.joined_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</small>}</span>
          </li>)}</ul> : <p className="muted">No students have joined this team yet.</p>}
        </section>}
      </div>}
    </article>;
  };

  return <main className="dash">
    <header className="dashNav"><Link className="brand" href="/"><span className="logo">T</span> TradeRoom</Link><button className="btn ghost small" onClick={logout}>Logout</button></header>
    <section className="dashContent">
      <div className="eyebrow">{profile.role.toUpperCase()} WORKSPACE</div>
      <div className="profileHeading"><h1>સ્વાગત છે, {profile.full_name}</h1><button type="button" className="btn ghost small" disabled={!!busy} aria-expanded={editingProfile} onClick={()=>{setEditingProfile(!editingProfile);setProfileName(profile.full_name);}}>Edit profile name</button></div>
      {editingProfile && <form className="teamForm profileEditor" onSubmit={saveProfileName}>
        <label>Profile name<input required maxLength={100} value={profileName} onChange={e=>setProfileName(e.target.value)} autoFocus/></label>
        <div className="nameEditorActions"><button className="btn small" disabled={!!busy || !profileName.trim() || profileName.trim() === profile.full_name}>{busy==="profile"?"Saving…":"Save name"}</button>
        <button type="button" className="btn ghost small" disabled={!!busy} onClick={()=>setEditingProfile(false)}>Cancel</button></div>
      </form>}
      <p className="muted">{educator ? "તમારી trading teams બનાવો અને વિદ્યાર્થીઓને જોડો." : "Educators ની teams શોધો અને જોડાઓ."}</p>
      {error && <div className="message errorMessage" role="alert">{error}</div>}
      {notice && <div className="message" role="status">{notice}</div>}
      <div className="teamWorkspace">
        <section className="teamPanel">
          <div className="sectionHead"><h2>My teams</h2><span>{myTeams.length} teams</span></div>
          {myTeams.length ? myTeams.map(team=>card(team,true)) : <div className="emptyTeam">{educator ? "હજુ કોઈ team નથી. નવી team બનાવો." : "હજુ કોઈ team join કરી નથી."}</div>}
        </section>
        {educator ? <section className="teamPanel"><h2>Create a team</h2>
          <form className="teamForm" onSubmit={createTeam}>
          <label>Team name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Price Action Academy"/></label>
          <label>Description<textarea maxLength={500} rows={4} value={description} onChange={e=>setDescription(e.target.value)} placeholder="તમારા students શું શીખશે?"/></label>
          <button className="btn" disabled={!!busy || !name.trim()}>{busy==="create"?"Creating…":"Create team"}</button>
          </form>
        </section> : <section className="teamPanel"><div className="sectionHead"><h2>Discover teams</h2><button className="btn ghost small" disabled={!!busy} onClick={refreshDashboard}>{busy==="refresh"?"Loading…":"Refresh"}</button></div>
          {available.length ? available.map(team=>card(team,false)): <div className="emptyTeam">અત્યારે join કરવા માટે બીજી teams ઉપલબ્ધ નથી.</div>}
        </section>}
      </div>
      <section className="accountBox"><b>Live Chart Room</b><p>તમારી Team નું chart ખોલો. Demo candles અને drawings Team members વચ્ચે sync થાય છે.</p></section>
    </section>
  </main>;
}
