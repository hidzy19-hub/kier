"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, CalendarDays, ChevronDown, CircleHelp, Database, Menu, RefreshCw, Search, ShieldCheck, Swords, Trophy, Users, UserRound, Zap } from "lucide-react";

type League = { league: { id: number; name: string; logo: string }; country: { name: string }; seasons: { year: number; current: boolean; coverage?: Record<string, boolean> }[] };
type Team = { id: number; name: string; logo?: string };
type Fixture = { fixture: { id: number; date: string; status: { short: string; long: string } }; league: { name: string; round?: string }; teams: { home: Team; away: Team }; goals: { home: number | null; away: number | null } };
type ApiResult<T> = { configured: boolean; data?: T; error?: unknown; results?: number };
type Tab = "matches" | "league" | "teams" | "players" | "tactics";

async function api<T>(query: string): Promise<ApiResult<T>> {
  const response = await fetch(`/api/football?${query}`);
  return response.json();
}
const tabs: { id: Tab; label: string; icon: typeof Activity }[] = [
  { id: "matches", label: "Match Center", icon: Activity },
  { id: "league", label: "League", icon: Trophy },
  { id: "teams", label: "Team Analysis", icon: Users },
  { id: "players", label: "Player Analysis", icon: UserRound },
  { id: "tactics", label: "Tactical Analysis", icon: Swords }
];
const date = (value: string) => new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(value));
const Logo = ({ team, large = false }: { team?: Team; large?: boolean }) => team?.logo
  ? <img className={large ? "crest crest-large" : "crest"} src={team.logo} alt={`Logo ${team.name}`} />
  : <span className={large ? "crest crest-large crest-empty" : "crest crest-empty"} aria-label="Logo tidak tersedia"><ShieldCheck size={large ? 25 : 16}/></span>;

export default function Home() {
  const [tab, setTab] = useState<Tab>("matches");
  const [leagues, setLeagues] = useState<League[]>([]);
  const [leagueId, setLeagueId] = useState("");
  const [season, setSeason] = useState("");
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [selected, setSelected] = useState<Fixture | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [message, setMessage] = useState("Menghubungkan ke API-Football…");
  const [teamStats, setTeamStats] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [standings, setStandings] = useState<any[]>([]);

  const loadLeagues = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api<League[]>("type=leagues&country=Indonesia");
      setConfigured(result.configured);
      if (!result.configured) { setMessage(String(result.error)); setLeagues([]); return; }
      const list = result.data ?? [];
      setLeagues(list);
      if (!list.length) { setMessage("API tidak mengembalikan kompetisi Indonesia untuk akun ini."); return; }
      const preferred = list.find((item) => /liga 1/i.test(item.league.name)) ?? list[0];
      const current = preferred.seasons?.find((item) => item.current) ?? preferred.seasons?.[preferred.seasons.length - 1];
      setLeagueId(String(preferred.league.id));
      setSeason(String(current?.year ?? ""));
      setMessage(`${list.length} kompetisi Indonesia ditemukan`);
    } catch { setMessage("Gagal mengambil daftar kompetisi."); }
    finally { setLoading(false); }
  }, []);

  const loadFixtures = useCallback(async () => {
    if (!leagueId || !season) return;
    setLoading(true);
    try {
      const result = await api<Fixture[]>(`type=fixtures&league=${leagueId}&season=${season}&next=30`);
      if (result.error) { setFixtures([]); setMessage("Jadwal tidak tersedia: " + JSON.stringify(result.error)); return; }
      const list = result.data ?? [];
      setFixtures(list);
      setSelected((old) => old && list.some((item) => item.fixture.id === old.fixture.id) ? old : list[0] ?? null);
      setMessage(`${list.length} pertandingan dari API-Football`);
    } catch { setMessage("Gagal mengambil jadwal pertandingan."); }
    finally { setLoading(false); }
  }, [leagueId, season]);

  useEffect(() => { void loadLeagues(); }, [loadLeagues]);
  useEffect(() => { void loadFixtures(); }, [loadFixtures]);

  const activeLeague = leagues.find((item) => String(item.league.id) === leagueId);
  const teams = useMemo(() => {
    const map = new Map<number, Team>();
    fixtures.forEach((match) => { map.set(match.teams.home.id, match.teams.home); map.set(match.teams.away.id, match.teams.away); });
    return [...map.values()];
  }, [fixtures]);
  const visibleFixtures = fixtures.filter((match) => `${match.teams.home.name} ${match.teams.away.name}`.toLowerCase().includes(search.toLowerCase()));
  const selectedSeason = activeLeague?.seasons?.find((item) => String(item.year) === season);

  useEffect(() => {
    if (!selected || !leagueId || !season || !configured) return;
    let alive = true;
    Promise.all([
      api<any>(`type=team-stats&team=${selected.teams.home.id}&league=${leagueId}&season=${season}`),
      api<any>(`type=standings&league=${leagueId}&season=${season}`)
    ]).then(([stats, table]) => {
      if (!alive) return;
      setTeamStats({ home: stats.data?.[0] ?? null, error: stats.error });
      setStandings(table.data?.[0]?.league?.standings?.[0] ?? []);
    }).catch(() => { if (alive) setTeamStats(null); });
    return () => { alive = false; };
  }, [selected, leagueId, season, configured]);

  useEffect(() => {
    if (tab !== "players" || !leagueId || !season || !configured) return;
    let alive = true;
    api<any[]>(`type=players&league=${leagueId}&season=${season}&page=1`).then((result) => {
      if (alive) setPlayers(result.data ?? []);
    }).catch(() => { if (alive) setPlayers([]); });
    return () => { alive = false; };
  }, [tab, leagueId, season, configured]);

  const prediction = useMemo(() => {
    if (!selected || !teamStats?.home) return null;
    const stats = teamStats.home;
    const played = Number(stats.fixtures?.played?.total ?? 0);
    const scored = Number(stats.goals?.for?.average?.total ?? 0);
    const conceded = Number(stats.goals?.against?.average?.total ?? 0);
    if (played < 5 || !Number.isFinite(scored) || !Number.isFinite(conceded) || scored <= 0) return null;
    return { played, scored, conceded };
  }, [selected, teamStats]);

  const heading = tabs.find((item) => item.id === tab)?.label ?? "Match Center";

  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark"><Activity size={21}/></span><span>TACTIQ<span className="brand-ai">AI</span><small>FOOTBALL INTELLIGENCE</small></span></a>
      <div className="side-label">WORKSPACE</div>
      {tabs.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? "nav-item active" : "nav-item"} onClick={() => setTab(id)}><Icon size={17}/>{label}</button>)}
      <div className="sidebar-bottom">
        <div className="data-card"><Database size={16}/><div><strong>API-Football</strong><small>{configured ? "Connected · server-side" : "Key not configured"}</small></div><i className={configured ? "status-dot live" : "status-dot"}/></div>
        <div className="profile"><span className="avatar">TA</span><div><strong>TACTIQ AI</strong><small>Indonesia workspace</small></div><Menu size={16}/></div>
      </div>
    </aside>

    <section className="main-area">
      <header className="topbar"><div className="breadcrumb">Indonesia <span>/</span> <strong>{heading}</strong></div><div className="top-actions"><span className="system-status"><i className={configured ? "status-dot live" : "status-dot"}/>{configured ? "API CONNECTED" : "API NOT CONFIGURED"}</span><button className="icon-button" onClick={() => void loadLeagues()} aria-label="Refresh"><RefreshCw size={17}/></button></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> INDONESIAN FOOTBALL DATA</div><h1>{tab === "matches" ? "Match intelligence." : tab === "league" ? "League overview." : tab === "teams" ? "Team performance." : tab === "players" ? "Player insights." : "Tactical signals."}</h1><p>Analisis berbasis data API-Football. Tidak ada statistik demo atau angka rekaan.</p></div><div className="heading-right"><div className="date-chip"><CalendarDays size={15}/>{new Intl.DateTimeFormat("id-ID",{day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Jakarta"}).format(new Date())}</div></div></div>
        <div className="notice-bar"><ShieldCheck size={17}/><span><strong>Evidence first.</strong> Data yang tidak disediakan API ditandai belum tersedia, bukan diisi asumsi.</span><span className="notice-status">{message}</span></div>
        <div className="section-head"><div><span className="section-kicker">COMPETITION FILTER</span><h2>Indonesia competitions</h2></div><div className="selector-wrap"><label>LEAGUE</label><div className="select-shell"><Trophy size={15}/><select value={leagueId} onChange={(event) => { const value = event.target.value; setLeagueId(value); const chosen = leagues.find((item) => String(item.league.id) === value); const latest = chosen?.seasons?.find((item) => item.current) ?? chosen?.seasons?.[chosen.seasons.length - 1]; setSeason(String(latest?.year ?? "")); }}><option value="">Pilih liga</option>{leagues.map((item) => <option key={item.league.id} value={item.league.id}>{item.league.name}</option>)}</select><ChevronDown size={15}/></div></div></div>

        {tab === "matches" && <div className="match-layout">
          <div className="match-list"><div className="match-list-top"><span>{activeLeague?.league.name ?? "Fixtures"} <span className="muted-text">/ {season || "season"}</span></span><span className="count">{visibleFixtures.length} MATCHES</span></div><div className="search-wrap"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari klub..."/></div>
            {loading && <div className="loading-line">Memuat data…</div>}
            {visibleFixtures.map((match) => <button key={match.fixture.id} className={selected?.fixture.id === match.fixture.id ? "fixture selected" : "fixture"} onClick={() => setSelected(match)}><div className="fixture-date">{date(match.fixture.date)}<span className="upcoming-tag">{match.fixture.status.short}</span></div><div className="fixture-teams"><span className="team-name"><Logo team={match.teams.home}/>{match.teams.home.name}</span><strong>{match.goals.home ?? "—"} : {match.goals.away ?? "—"}</strong></div><div className="fixture-teams"><span className="team-name"><Logo team={match.teams.away}/>{match.teams.away.name}</span><span className="muted-text">{match.league.round ?? ""}</span></div></button>)}
            {!loading && !visibleFixtures.length && <div className="empty-state">{configured ? "Tidak ada fixture untuk filter ini." : "Pasang API_FOOTBALL_KEY sebagai secret di Netlify untuk memuat data."}</div>}
          </div>
          <div className="analysis-panel"><div className="analysis-topline"><span className="section-kicker">MATCH BREAKDOWN</span><span className="model-pill"><i className="status-dot live"/> API DATA</span></div>
            {selected ? <><div className="matchup"><div className="club"><Logo team={selected.teams.home} large/><strong>{selected.teams.home.name}</strong><small>HOME</small></div><div className="versus"><span>VS</span><small>{date(selected.fixture.date)}</small></div><div className="club"><Logo team={selected.teams.away} large/><strong>{selected.teams.away.name}</strong><small>AWAY</small></div></div>
            <div className="probability-heading"><span>FORECAST STATUS</span><span className="confidence">NO UNSUPPORTED ODDS</span></div>
            {prediction ? <div className="stats-grid"><div><span>HOME TEAM GOALS / MATCH</span><strong>{prediction.scored.toFixed(2)}</strong></div><div><span>HOME TEAM CONCEDED / MATCH</span><strong>{prediction.conceded.toFixed(2)}</strong></div><div><span>SEASON MATCHES</span><strong>{prediction.played}</strong></div></div> : <div className="empty-state">Probabilitas belum tersedia. Butuh statistik kedua tim dan sampel yang memadai; API belum menyediakan cukup data untuk estimasi ini.</div>}
            <div className="expected-goals"><div><span>LINEUP / INJURY / xG</span><strong>Belum tersedia</strong></div><div className="xg-note">Tidak diasumsikan<br/>tanpa sumber data</div></div></> : <div className="empty-state">Pilih pertandingan untuk melihat detail.</div>}
          </div>
        </div>}

        {tab === "league" && <section className="data-panel"><div className="panel-title"><div><span className="section-kicker">LEAGUE TABLE</span><h2>{activeLeague?.league.name ?? "Kompetisi"}</h2></div><span className="model-pill">{season || "Season tidak tersedia"}</span></div>{standings.length ? <div className="table-wrap"><table><thead><tr><th>#</th><th>Klub</th><th>MP</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>Pts</th></tr></thead><tbody>{standings.map((row: any) => <tr key={row.team.id}><td>{row.rank}</td><td className="table-team"><Logo team={row.team}/>{row.team.name}</td><td>{row.all.played}</td><td>{row.all.win}</td><td>{row.all.draw}</td><td>{row.all.lose}</td><td>{row.all.goals.for}</td><td>{row.all.goals.against}</td><td><b>{row.points}</b></td></tr>)}</tbody></table></div> : <div className="empty-state">Klasemen belum tersedia dari endpoint API untuk liga dan musim ini.</div>}</section>}

        {tab === "teams" && <section className="data-panel"><div className="panel-title"><div><span className="section-kicker">TEAMS IN RETURNED FIXTURES</span><h2>Team directory</h2></div><span className="model-pill">{teams.length} teams</span></div><div className="team-grid">{teams.map((team) => <article className="team-card" key={team.id}><Logo team={team} large/><div><strong>{team.name}</strong><small>Team ID: {team.id}</small></div></article>)}</div>{!teams.length && <div className="empty-state">Daftar klub muncul setelah fixture tersedia dari API.</div>}</section>}

        {tab === "players" && <section className="data-panel"><div className="panel-title"><div><span className="section-kicker">PLAYER DATA</span><h2>Player analysis</h2></div><span className="model-pill">API-Football</span></div>{players.length ? <div className="player-grid">{players.map((item: any) => <article className="player-card" key={item.player.id}><div className="player-avatar"><UserRound/></div><div><strong>{item.player.name}</strong><small>{item.statistics?.[0]?.team?.name ?? "Team unavailable"}</small><p>Appearances: {item.statistics?.[0]?.games?.appearences ?? "—"} · Goals: {item.statistics?.[0]?.goals?.total ?? "—"} · Assists: {item.statistics?.[0]?.goals?.assists ?? "—"}</p></div></article>)}</div> : <div className="empty-state">Data pemain belum tersedia untuk liga/musim ini atau endpoint tidak termasuk paket API. Statistik pemain tidak dibuat-buat.</div>}</section>}

        {tab === "tactics" && <section className="data-panel"><div className="panel-title"><div><span className="section-kicker">TACTICAL ANALYSIS</span><h2>Available tactical signals</h2></div><span className="model-pill">Evidence only</span></div><div className="team-grid"><article className="signal-card"><Zap/><div className="signal-label">FORMATION</div><strong>Belum tersedia</strong><p>Formasi aktual tidak disimpulkan dari hasil skor.</p></article><article className="signal-card"><Activity/><div className="signal-label">ATTACK / DEFENCE</div><strong>{teamStats?.home ? "Team stats available" : "Belum tersedia"}</strong><p>{teamStats?.home ? "Statistik umum tim dapat diperiksa; detail taktik tidak disediakan oleh endpoint ini." : "Statistik tim akan tampil bila API mengembalikan data untuk pertandingan terpilih."}</p></article><article className="signal-card"><CircleHelp/><div className="signal-label">PRESSING / POSSESSION MAP</div><strong>Belum tersedia</strong><p>Data event dan tracking tidak tersedia dari resource yang digunakan.</p></article></div></section>}

        <footer className="footer"><span>TACTIQ AI <b>·</b> FOOTBALL INTELLIGENCE PLATFORM</span><span>Source: API-Football v3 · Indonesia</span></footer>
      </div>
    </section>
    <nav className="mobile-nav" aria-label="Navigasi utama">{tabs.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}><Icon size={18}/><span>{label === "Match Center" ? "Match" : label === "Team Analysis" ? "Teams" : label === "Player Analysis" ? "Players" : label === "Tactical Analysis" ? "Tactics" : "League"}</span></button>)}</nav>
  </main>;
}
