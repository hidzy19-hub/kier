# TACTIQ AI

Football intelligence dashboard MVP. TACTIQ AI is designed to explain match forecasts using available evidence rather than relying on league-table position alone.

## Current MVP

- Responsive dark analytics dashboard.
- Competition selector and fixture search.
- Server-side football-data.org v4 integration.
- Match outcome estimates using a transparent Poisson baseline.
- Expected-goals proxy from historical goals scored and conceded.
- Explicit data-gap and sample-size messaging.
- Demo mode when no API token is configured.

## Requirements

- Node.js 18.17+
- npm
- Optional: football-data.org API token

## Run locally

```bash
npm install
cp .env.example .env.local
```

Add your token to `.env.local`:

```env
FOOTBALL_DATA_API_KEY=your_token_here
```

Then:

```bash
npm run dev
```

Open http://localhost:3000.

Without a token, the dashboard runs with clearly labelled illustrative demo fixtures. The API token is only read by the Next.js server route and is never exposed to browser code.

## Data integration

The server route proxies:
- `GET /v4/competitions/`
- `GET /v4/competitions/{code}/matches`

The provider's competition coverage depends on the account plan. Indonesian and Asian competitions may not be available in football-data.org; verify coverage before treating it as a supported source.

## Forecast limitations

The baseline model estimates expected goals from historical goals scored and conceded, applies a small home advantage, then converts those estimates into win/draw/loss probabilities with a Poisson distribution.

This is **not** a trained professional forecasting model. The provider does not supply all required inputs for injuries, fitness, detailed lineups, xG, or tactical systems. Those fields are explicitly treated as unknown. The current interface does not claim to analyze them.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `FOOTBALL_DATA_API_KEY` | No | API token from football-data.org |

## Roadmap

1. Add additional providers for Indonesian and Asian competition coverage.
2. Persist fixtures, results, and team form in PostgreSQL.
3. Add Elo ratings, backtesting, and probability calibration.
4. Add verified injury, lineup, and player-availability sources.
5. Add structured tactical analysis with source attribution.
6. Add post-match model evaluation.

## License

Private project unless the repository owner chooses a license.
