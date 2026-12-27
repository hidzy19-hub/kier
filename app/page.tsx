"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, CalendarDays, ChevronDown, CircleHelp, Crosshair, Database, Gauge, Menu, RefreshCw, Search, ShieldCheck, Swords, Target, TrendingUp, Trophy, Users, X } from "lucide-react";

type Team = { id?: number; name: string; shortName?: string; crest?: string };
type Match = {
  id: number; utcDate: string; status: string; matchday?: number;
  homeTeam: Team; awayTeam: Team;
  score?: { fullTime?: { home: number | null; away: number | null } };
};
type Competition = { id: number; name: string; code: string; emblem?: string; area?: { name: string } };

const demoMatches: Match[] = [
  { id: 1, utcDate: "2027-01-08T12:00:00Z", status: "SCHEDULED", homeTeam: { name: "Arsenal", shortName: "ARS" }, awayTeam: { name: "Liverpool", shortName: "LIV" } },
  { id: 2, utcDate: "2027-01-08T15:30:00Z", status: "SCHEDULED", homeTeam: { name: "Manchester City", shortName: "MCI" }, awayTeam: { name: "Chelsea", shortName: "CHE" } },
  { id: 3, utcDate: "2027-01-09T14:00:00Z", status: "SCHEDULED", homeTeam: { name: "Tottenham", shortName: "TOT" }, awayTeam: { name: "Newcastle", shortName: "NEW" } }
];

const demoCompetitions: Competition[] = [
  { id: 2021, code: "PL", name: "Premier League", area: { name: "England" } },
  { id: 2014, code: "PD", name: "La Liga", area: { name: "Spain" } },
  { id: 2001, code: "CL", name: "UEFA Champions League", area: { name: "Europe" } },
  { id: 2019, code: "SA", name: "Serie A", area: { name: "Italy" } },
  { id: 2002, code: "BL1", name: "Bundesliga", area: { name: "Germany" } }
];

function initials(name: string) {
  return name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}
function dateLabel(value: string) {
  return new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(value));
}
function estimate(home: string, away: string, matches: Match[]) {
  const finished = matches.filter((m) => m.status === "FINISHED" && m.score?.fullTime?.home !== null && m.score?.fullTime?.away !== null);
  const allGoals = finished.flatMap((m) => [m.score?.fullTime?.home ?? 0, m.score?.fullTime?.away ?? 0]);
  const leagueAvg = allGoals.length ? allGoals.reduce((a, b) => a + b, 0) / allGoals.length : 2.6;
  const teamStats = (name: string) => {
    const played = finished.filter((m) => m.homeTeam.name === name || m.awayTeam.name === name);
    if (!played.length) return { scored: leagueAvg / 2, conceded: leagueAvg / 2, n: 0 };
    let scored = 0, conceded = 0;
    played.forEach((m) => {
      const h = m.score?.fullTime?.home ?? 0, a = m.score?.fullTime?.away ?? 0;
      if (m.homeTeam.name === name) { scored += h; conceded += a; }
      else { scored += a; conceded += h; }
    });
    return { scored: scored / played.length, conceded: conceded / played.length, n: played.length };
  };
  const hs = teamStats(home), as = teamStats(away);
  const homeX = Math.max(0.25, Math.min(3.2, (hs.scored * 0.62 + as.conceded * 0.38) * 1.08));
  const awayX = Math.max(0.2, Math.min(3.0, as.scored * 0.58 + hs.conceded * 0.42));
  const poisson = (lambda: number, k: number) => Math.exp(-lambda) * Math.pow(lambda, k) / factorial(k);
  let hWin = 0, draw = 0, aWin = 0;
  for (let h = 0; h <= 7; h++) for (let a = 0; a <= 7; a++) {
    const p = poisson(homeX, h) * poisson(awayX, a);
    if (h > a) hWin += p; else if (h === a) draw += p; else aWin += p;
  }
  const total = hWin + draw + aWin;
  return {
    home: Math.round(hWin / total * 100), draw: Math.round(draw / total * 100),
    away: Math.round(aWin / total * 100), homeX: homeX.toFixed(2), awayX: awayX.toFixed(2),
    homeGames: hs.n, awayGames: as.n, sample: finished.length
  };
}
function factorial(n: number): number { return n <= 1 ? 1 : n * factorial(n - 1); }

export default function Home() {
  const [competitions, setCompetitions] = useState<Competition[]>(demoCompetitions);
  const [competition, setCompetition] = useState("PL");
  const [matches, setMatches] = useState<Match[]>(demoMatches);
  const [selected, setSelected] = useState<Match>(demoMatches[0]);
  const [apiReady, setApiReady] = useState(false);
  const [apiMessage, setApiMessage] = useState("Mode demo · API belum dikonfigurasi");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("overview");
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch("/api/football?type=competitions").then((r) => r.json()).then((payload) => {
      if (payload.configured && payload.data?.competitions) {
        const available = payload.data.competitions as Competition[];
        setCompetitions(available);
        setApiReady(true);
        setApiMessage("Terhubung · football-data.org");
        const first = available.find((c) => c.code === "PL") ?? available[0];
        if (first) setCompetition(first.code);
      } else if (payload.error) setApiMessage(payload.error);
    }).catch(() => setApiMessage("API tidak dapat dijangkau · mode demo"));
  }, []);

  useEffect(() => {
    if (!apiReady) return;
    setLoading(true);
    fetch(`/api/football?type=matches&competition=${encodeURIComponent(competition)}`)
      .then((r) => r.json()).then((payload) => {
        if (payload.data?.matches) {
          const list = payload.data.matches as Match[];
          setMatches(list);
          if (list.length) setSelected(list.find((m) => m.status !== "FINISHED") ?? list[0]);
          setApiMessage("Data kompetisi berhasil diperbarui");
        } else if (payload.error) setApiMessage(payload.error);
      }).catch(() => setApiMessage("Gagal mengambil jadwal pertandingan"))
      .finally(() => setLoading(false));
  }, [competition, apiReady]);

  const filtered = useMemo(() => matches.filter((m) => `${m.homeTeam.name} ${m.awayTeam.name}`.toLowerCase().includes(query.toLowerCase())).slice(0, 8), [matches, query]);
  const prediction = useMemo(() => estimate(selected.homeTeam.name, selected.awayTeam.name, matches), [selected, matches]);
  const selectedCompetition = competitions.find((c) => c.code === competition);
  const isDemo = !apiReady || prediction.sample === 0;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#"><span className="brand-mark"><Activity size={21} /></span><span>TACTIQ<span className="brand-ai">AI</span><small>FOOTBALL INTELLIGENCE</small></span></a>
        <div className="side-label">WORKSPACE</div>
        <button className={tab === "overview" ? "nav-item active" : "nav-item"} onClick={() => setTab("overview")}><BarChart3 size={17}/> Match Center</button>
        <button className={tab === "analysis" ? "nav-item active" : "nav-item"} onClick={() => setTab("analysis")}><Crosshair size={17}/> Deep Analysis</button>
        <button className={tab === "teams" ? "nav-item active" : "nav-item"} onClick={() => setTab("teams")}><Users size={17}/> Team Explorer</button>
        <div className="side-label side-label-spaced">INTELLIGENCE</div>
        <div className="nav-item muted"><Target size={17}/> Prediction Lab <span className="soon">SOON</span></div>
        <div className="nav-item muted"><Swords size={17}/> Tactical Board <span className="soon">SOON</span></div>
        <div className="sidebar-bottom">
          <div className="data-card"><div className="data-card-icon"><Database size={16}/></div><div><strong>Data connection</strong><small>{apiReady ? "Provider connected" : "Demo environment"}</small></div><span className={apiReady ? "status-dot live" : "status-dot"} /></div>
          <div className="profile"><div className="avatar">TA</div><div><strong>TACTIQ Analyst</strong><small>Free workspace</small></div><Menu size={17}/></div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>{tab === "overview" ? "Match Center" : tab === "analysis" ? "Deep Analysis" : "Team Explorer"}</strong></div>
          <div className="top-actions"><span className="system-status"><span className="status-dot live"/> SYSTEM OPERATIONAL</span><button className="icon-button" aria-label="Help"><CircleHelp size={18}/></button></div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div><div className="eyebrow"><span className="eyebrow-line"/> FOOTBALL, WITH CONTEXT</div><h1>{tab === "overview" ? "Match intelligence." : tab === "analysis" ? "Deep match analysis." : "Team explorer."}</h1><p>Analisis berbasis performa, bukan sekadar posisi di klasemen.</p></div>
            <div className="heading-right"><div className="date-chip"><CalendarDays size={15}/>{new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date())}</div><button className="refresh-button" onClick={() => window.location.reload()}><RefreshCw size={15}/> Refresh data</button></div>
          </div>

          <div className="notice-bar"><div className="notice-icon"><ShieldCheck size={17}/></div><span><strong>Evidence first.</strong> Setiap prediksi harus punya dasar data. Faktor yang tidak tersedia tidak akan diasumsikan sebagai fakta.</span><span className="notice-status">{apiMessage}</span></div>

          <div className="section-head"><div><span className="section-kicker">01 / FIXTURE SELECTOR</span><h2>Pilih pertandingan</h2></div><div className="selector-wrap"><label htmlFor="competition">KOMPETISI</label><div className="select-shell"><Trophy size={15}/><select id="competition" value={competition} onChange={(e) => setCompetition(e.target.value)}>{competitions.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select><ChevronDown size={15}/></div></div></div>

          <div className="match-layout">
            <div className="match-list">
              <div className="match-list-top"><span>{selectedCompetition?.name ?? "Competition"} <span className="muted-text">/ Fixtures</span></span><span className="count">{filtered.length} MATCHES</span></div>
              <div className="search-wrap"><Search size={15}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari klub..." /></div>
              {loading && <div className="loading-line">Memuat pertandingan...</div>}
              {filtered.map((match) => <button key={match.id} className={selected.id === match.id ? "fixture selected" : "fixture"} onClick={() => setSelected(match)}>
                <div className="fixture-date">{dateLabel(match.utcDate)} <span className={match.status === "FINISHED" ? "finished-tag" : "upcoming-tag"}>{match.status === "FINISHED" ? "FT" : match.status === "IN_PLAY" ? "LIVE" : "UPCOMING"}</span></div>
                <div className="fixture-teams"><span className="team-name"><i>{initials(match.homeTeam.name)}</i>{match.homeTeam.name}</span><strong>{match.score?.fullTime?.home ?? "—"} : {match.score?.fullTime?.away ?? "—"}</strong></div>
                <div className="fixture-teams"><span className="team-name"><i>{initials(match.awayTeam.name)}</i>{match.awayTeam.name}</span><ArrowRight size={14}/></div>
              </button>)}
              {!filtered.length && <div className="empty-state">Tidak ada pertandingan yang cocok.</div>}
              <div className="list-foot">Pilih pertandingan untuk melihat analisis <ArrowRight size={13}/></div>
            </div>

            <div className="analysis-panel">
              <div className="analysis-topline"><span className="section-kicker">02 / MATCH BREAKDOWN</span><span className="model-pill"><span className="status-dot live"/> POISSON MODEL</span></div>
              <div className="matchup">
                <div className="club"><div className="club-crest">{initials(selected.homeTeam.name)}</div><strong>{selected.homeTeam.name}</strong><small>HOME</small></div>
                <div className="versus"><span>VS</span><small>{dateLabel(selected.utcDate)}</small></div>
                <div className="club"><div className="club-crest away">{initials(selected.awayTeam.name)}</div><strong>{selected.awayTeam.name}</strong><small>AWAY</small></div>
              </div>
              <div className="probability-heading"><span>OUTCOME PROBABILITY</span><span className="confidence">MODEL ESTIMATE</span></div>
              <div className="probability-bars">
                <div className="prob-row"><div><span>{selected.homeTeam.shortName ?? initials(selected.homeTeam.name)} WIN</span><strong>{prediction.home}%</strong></div><div className="bar-track"><i style={{width: prediction.home + "%"}}/></div></div>
                <div className="prob-row"><div><span>DRAW</span><strong>{prediction.draw}%</strong></div><div className="bar-track"><i className="draw-bar" style={{width: prediction.draw + "%"}}/></div></div>
                <div className="prob-row"><div><span>{selected.awayTeam.shortName ?? initials(selected.awayTeam.name)} WIN</span><strong>{prediction.away}%</strong></div><div className="bar-track"><i className="away-bar" style={{width: prediction.away + "%"}}/></div></div>
              </div>
              <div className="expected-goals"><div><span>EXPECTED GOALS</span><strong>{prediction.homeX} <em>—</em> {prediction.awayX}</strong></div><div className="xg-note">Poisson estimate<br/>from goals scored & conceded</div></div>
              <div className="panel-footer"><span><Gauge size={14}/> {prediction.sample ? `SAMPLE: ${prediction.sample} FINISHED MATCHES` : "INSUFFICIENT MATCH HISTORY"}</span><span>{isDemo ? "ILLUSTRATIVE DATA" : "HISTORICAL RESULTS"}</span></div>
            </div>
          </div>

          <div className="section-head lower-head"><div><span className="section-kicker">03 / PERFORMANCE SIGNALS</span><h2>What shapes the forecast</h2></div><span className="muted-text">Model inputs · available data only</span></div>
          <div className="signals-grid">
            <div className="signal-card"><div className="signal-icon"><TrendingUp size={17}/></div><div className="signal-label">ATTACK OUTPUT</div><strong>{prediction.homeX} <small>vs</small> {prediction.awayX}</strong><p>Estimasi gol dari rata-rata gol cetak dan kebobolan.</p><div className="signal-meta"><span>EXPECTED GOALS</span><ArrowUpRight size={14}/></div></div>
            <div className="signal-card"><div className="signal-icon amber"><Activity size={17}/></div><div className="signal-label">RECENT SAMPLE</div><strong>{prediction.homeGames + prediction.awayGames}<small> team matches</small></strong><p>Jumlah pertandingan historis yang ditemukan untuk kedua tim.</p><div className="signal-meta"><span>FORM COVERAGE</span><ArrowUpRight size={14}/></div></div>
            <div className="signal-card"><div className="signal-icon blue"><ShieldCheck size={17}/></div><div className="signal-label">DATA RELIABILITY</div><strong>{prediction.sample >= 10 ? "Moderate" : prediction.sample > 0 ? "Limited" : "Low"}</strong><p>{prediction.sample ? "Estimasi dibangun dari hasil pertandingan yang tersedia." : "Tambahkan API key dan data historis untuk estimasi berbasis hasil nyata."}</p><div className="signal-meta"><span>TRANSPARENCY CHECK</span><ArrowDownRight size={14}/></div></div>
          </div>

          <div className="bottom-grid">
            <div className="method-card"><div className="method-title"><div><span className="section-kicker">MODEL NOTES</span><h3>How the model thinks</h3></div><span className="method-version">BASELINE V0.1</span></div><div className="method-steps"><div><b>01</b><span><strong>Historical goals</strong><small>Gol cetak dan kebobolan dari pertandingan selesai.</small></span></div><div><b>02</b><span><strong>Expected goals proxy</strong><small>Rata-rata serangan dan pertahanan, dengan penyesuaian kandang.</small></span></div><div><b>03</b><span><strong>Poisson distribution</strong><small>Mengubah estimasi gol menjadi probabilitas menang, seri, kalah.</small></span></div></div></div>
            <div className="limitations-card"><div className="limitation-head"><CircleHelp size={17}/><strong>Known data gaps</strong></div><p>Provider ini belum memasok semua variabel penting untuk analisis taktik tingkat lanjut.</p><div className="gap-tags"><span>Player injuries</span><span>Lineup detail</span><span>xG / xA</span><span>Physical condition</span><span>Coach tactics</span></div><small>Data gap ≠ faktor bernilai nol. Statusnya belum diketahui.</small></div>
          </div>
          <footer className="footer"><span>TACTIQ AI <b>·</b> FOOTBALL INTELLIGENCE PLATFORM</span><span>Built around evidence, not assumptions.</span></footer>
        </div>
      </section>
    </main>
  );
}