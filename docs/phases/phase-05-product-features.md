# Phase 05 — Dashboard, search, export & settings

**Status:** Done

## What was built

### Dashboard (`/dashboard`)

- `stats.service.ts` — aggregates totals, 30-day activity, work items by type, recent logs, top repos
- `GET /api/stats` + `DashboardView` with stat cards, activity bar chart, type breakdown, recent activity lists

### Search (`/search`)

- `search.service.ts` — full-text search across logs, notes, work items (Postgres `ILIKE` + tag matching)
- `GET /api/search?q=…` + `SearchPanel` UI

### Export

- `export.service.ts` — JSON dump of user's logs, notes, repos, work items
- `GET /api/export` — downloadable archive for backup or portability

### Health & config

- `GET /api/health` — Postgres, Neo4j, LLM connectivity probe
- `config.service.ts` — safe integration status (which providers configured, no secrets)
- Settings page shows auth providers, sync, model info

### UI polish (`src/app/globals.css`)

- Dark theme with glass cards, accent gradients, glow effects
- Animation utilities: `animate-fade-up`, `animate-scale-in`, stagger lists, skeleton loaders
- Consistent design tokens: `card`, `btn-primary`, `btn-ghost`, `input`, `badge`

### Pages map

| Route | Component |
| --- | --- |
| `/` | `DailyLog` (Today) |
| `/dashboard` | `DashboardView` |
| `/repos` | `ReposView` |
| `/repos/[id]` | `RepoDetail` |
| `/search` | `SearchPanel` |
| `/ask` | `AskView` |
| `/graph` | `GraphView` |
| `/settings` | `SettingsView` |

## How

Stats queries use Prisma `groupBy`, `count`, and ordered `findMany` — no raw SQL except in engagement streak (distinct dates). Search is intentionally simple keyword matching; semantic search lives in Ask.

Export returns a single JSON payload — easy to script, no zip dependency.

## Why

- **Dashboard** — answers "what have I been doing?" at a glance; complements the daily log loop.
- **Keyword search** — fast, works offline from LLM; good for exact terms (ticket ids, repo names).
- **Export** — trust: users own their data; required for any personal journal app.
- **Health endpoint** — one URL to check before demoing or deploying.
- **Visual polish** — a journal app you open every day should feel good, not like internal tooling.

## What next (from this phase)

Phase 06 made the **Today** page and navigation the retention hub — streaks, nudges, and low-friction logging.

## What's left from this phase

| Item | Notes |
| --- | --- |
| Dashboard date labels on activity chart | Bars have tooltips only; no x-axis labels |
| Search filters | No repo/date/type filters in search UI |
| Markdown export | JSON only |
| Settings: edit profile | Display name from OAuth only |
| Mobile layout | Sidebar fixed 224px; no responsive collapse |
| Dark/light toggle | Dark only |
