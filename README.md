# TACTIQ AI

Football intelligence for Indonesian competitions, powered by API-Football (API-Sports) v3.

## Setup

- Node.js 18.17+
- npm
- API-Football subscription/key

```bash
npm install
cp .env.example .env.local
```

Set `API_FOOTBALL_KEY` in `.env.local` for local development. In Netlify, add the same variable under Site configuration → Environment variables and mark it as a secret. Never use a `NEXT_PUBLIC_` prefix.

Run with `npm run dev`; production build with `npm run build`.

## API integration

The server-only route `/api/football` proxies API-Football v3 resources:
- `GET /leagues?country=Indonesia` to discover available Indonesian leagues and their seasons.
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

`API_FOOTBALL_KEY` is read only by the Next.js server route. Never commit local env files or place credentials in client-side variables. Rotate any previously exposed provider credential.
