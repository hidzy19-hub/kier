import { NextRequest, NextResponse } from "next/server";

const API_BASE = "https://api.football-data.org/v4";

export async function GET(request: NextRequest) {
  const token = process.env.FOOTBALL_DATA_API_KEY;
  if (!token) {
    return NextResponse.json(
      { configured: false, message: "FOOTBALL_DATA_API_KEY belum dipasang.", data: null },
      { status: 200 }
    );
  }

  const type = request.nextUrl.searchParams.get("type") ?? "competitions";
  const competition = request.nextUrl.searchParams.get("competition") ?? "PL";
  const dateFrom = request.nextUrl.searchParams.get("dateFrom");
  const dateTo = request.nextUrl.searchParams.get("dateTo");

  let path = "/competitions/";
  if (type === "matches") {
    path = `/competitions/${encodeURIComponent(competition)}/matches`;
  } else if (type !== "competitions") {
    return NextResponse.json({ error: "Tipe resource tidak didukung." }, { status: 400 });
  }

  const url = new URL(API_BASE + path);
  if (dateFrom) url.searchParams.set("dateFrom", dateFrom);
  if (dateTo) url.searchParams.set("dateTo", dateTo);

  try {
    const response = await fetch(url, {
      headers: { "X-Auth-Token": token },
      next: { revalidate: 900 }
    });
    const payload = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { configured: true, error: payload?.message ?? "Football data provider error.", status: response.status },
        { status: response.status }
      );
    }
    return NextResponse.json({ configured: true, data: payload });
  } catch {
    return NextResponse.json({ error: "Tidak dapat terhubung ke football-data.org." }, { status: 502 });
  }
}