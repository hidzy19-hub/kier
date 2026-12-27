import { NextRequest, NextResponse } from "next/server";

const API_BASE = "https://v3.football.api-sports.io";
const ALLOWED_TYPES = new Set(["leagues", "fixtures", "standings", "teams", "players", "team-stats"]);

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const key = process.env.API_FOOTBALL_KEY;
  if (!key) return NextResponse.json({ configured: false, error: "API_FOOTBALL_KEY belum dipasang sebagai environment secret.", data: null });

  const params = request.nextUrl.searchParams;
  const type = params.get("type") ?? "leagues";
  if (!ALLOWED_TYPES.has(type)) return NextResponse.json({ error: "Resource tidak didukung." }, { status: 400 });

  const query = new URLSearchParams();
  const allowed = ["country", "league", "season", "next", "last", "team", "fixture", "search", "page"];
  for (const name of allowed) {
    const value = params.get(name);
    if (value && /^[a-zA-Z0-9 ,._-]{1,80}$/.test(value)) query.set(name, value);
  }
  if (type === "leagues" && !query.has("country")) query.set("country", "Indonesia");
  const endpoint = type === "team-stats" ? "teams/statistics" : type;
  if (type === "team-stats" && (!query.has("team") || !query.has("league") || !query.has("season"))) {
    return NextResponse.json({ error: "Statistik tim membutuhkan team, league, dan season." }, { status: 400 });
  }
  if (type === "players" && (!query.has("league") || !query.has("season"))) {
    return NextResponse.json({ error: "Data pemain membutuhkan league dan season." }, { status: 400 });
  }
  const url = new URL(`${API_BASE}/${endpoint}`);
  query.forEach((value, name) => url.searchParams.set(name, value));

  try {
    const response = await fetch(url, {
      headers: { "x-apisports-key": key },
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 300 }
    });
    const payload = await response.json();
    if (!response.ok || payload.errors && Object.keys(payload.errors).length) {
      return NextResponse.json({ configured: true, error: payload.errors ?? payload.message ?? "API-Football request gagal.", status: response.status }, { status: response.status || 502 });
    }
    return NextResponse.json({ configured: true, data: payload.response ?? [], results: payload.results ?? 0, paging: payload.paging ?? null });
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError" ? "API-Football timeout." : "Tidak dapat menghubungi API-Football.";
    return NextResponse.json({ configured: true, error: message }, { status: 502 });
  }
}
