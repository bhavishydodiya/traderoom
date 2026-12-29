import Link from "next/link";

const features = [
  ["📊", "Live Chart Rooms", "Synchronize demo chart drawings and markers with your team."],
  ["👥", "Multiple Teams", "Student એકસાથે અનેક Educators ની Teams join કરી શકે."],
  ["🎓", "Educator Workspace", "Educator પોતાની trading team બનાવી શકે."],
  ["👤", "Student Accounts", "એક account વડે તમારી બધી teams મેનેજ કરો."]
];

export default function Home() {
  return <main className="shell">
    <nav className="nav"><Link className="brand" href="/"> <span className="logo">T</span> TradeRoom</Link>
      <div className="navlinks"><Link href="/login">Login</Link><Link className="btn small" href="/signup">Get Started</Link></div>
    </nav>
    <section className="hero">
      <div className="eyebrow">TRADING COMMUNITY PLATFORM</div>
      <h1>Learn. Trade.<br/><span>Stay in Sync.</span></h1>
      <p>તમારા પસંદગીના Trading Educators સાથે જોડાઓ, તમારી Teams એક જ જગ્યાએ મેનેજ કરો. Demo chart rooms સાથે practice કરો.</p>
      <div className="actions"><Link className="btn" href="/signup">Create free account →</Link><Link className="btn ghost" href="/chart-demo">Preview chart</Link><Link className="btn ghost" href="/login">Login</Link></div>
      <div className="heroNote">Multiple Educator Teams · Student & Educator Accounts</div>
    </section>
    <section className="features">
      {features.map(([icon,title,desc]) => <article className="feature" key={title}><div className="featureIcon">{icon}</div><h3>{title}</h3><p>{desc}</p></article>)}
    </section>
    <footer>© {new Date().getFullYear()} TradeRoom. Trading involves risk. This platform does not execute trades.</footer>
  </main>;
}
