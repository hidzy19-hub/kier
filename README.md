# TACTIQ AI

Football intelligence for Indonesian competitions, powered by API-Football (API-Sports) v3.

## Run locally

Requirements: Node.js 18.17+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `API_FOOTBALL_KEY` in `.env.local` for local development. Never use a `NEXT_PUBLIC_` prefix and never commit the key.

## Deploy to Vercel

This is a Next.js App Router project. Vercel detects Next.js automatically; no Netlify adapter or custom Vercel build configuration is required.

1. Import the GitHub repository `hidzy19-hub/kier` into Vercel.
2. Select branch `feat/tactiq-apifootball-indonesia` for a preview deployment, or merge it into the intended production branch first.
3. In Project Settings → Environment Variables, add `API_FOOTBALL_KEY` with the API-Football key. Keep it server-only (do not prefix it with `NEXT_PUBLIC_`). Enable it for the environments you use.
4. Deploy. Vercel uses the standard Next.js build command, `npm run build`.

For local Vercel parity, install the Vercel CLI and run `vercel dev` after linking the project. Do not commit `.vercel/` or environment files.

## API integration

The server-only route `/api/football` proxies API-Football v3 resources:
- `GET /leagues?country=Indonesia` to discover available Indonesian leagues and seasons.
- `GET /fixtures?league={id}&season={year}&next=30` for fixtures.
- `GET /standings?league={id}&season={year}` for league tables.
- `GET /teams/statistics?team={id}&league={id}&season={year}` for team aggregates.
- `GET /players?league={id}&season={year}&page=1` for player records.

League IDs and season coverage are discovered from the API response rather than hard-coded. Actual access depends on API-Sports coverage and subscription plan. The application intentionally displays empty/unavailable states if an endpoint returns no data or the key is missing.

## Data availability

Club crests use the provider's original `team.logo` URLs. If the API omits a logo, a neutral unavailable indicator is shown. Match lineups, injuries, xG, player event metrics, formation and tracking/pressing data are not inferred unless an API response supplies them. Tactical Analysis explicitly labels these gaps.

## Forecasting

No match probability is shown until the app has enough verified data to support one. Team statistics are shown with their sample size. The current version does not manufacture a probability from missing team/opponent statistics. It is a transparent data viewer, not a calibrated betting model.

## Security

`API_FOOTBALL_KEY` is read only by the Next.js server route. Configure it as a protected environment variable in Vercel. Never commit local env files or place credentials in client-side variables. Rotate any previously exposed provider credential.
