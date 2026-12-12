# Phase 03 — Auth & GitHub / Azure DevOps sync

**Status:** Done (configuration-dependent)

## What was built

### Authentication (`src/auth.ts`)

- **GitHub** provider with `read:user user:email repo` scope (repo access for sync)
- **Microsoft Entra ID** provider with optional Azure DevOps scope when `AZURE_DEVOPS_ORG` is set
- JWT session strategy — no DB session read per request (D4)
- Prisma adapter persists users and OAuth `Account` rows (tokens for sync)
- Sign-in page at `/signin`; app layout redirects unauthenticated users
- On sign-in: best-effort `syncDeveloper` to Neo4j

### Sync module (`src/server/services/sync/`)

| File | Role |
| --- | --- |
| `index.ts` | Orchestrates GitHub + ADO sync for a user |
| `github.ts` | Lists repos and issues using stored OAuth token |
| `azure-devops.ts` | Lists repos and work items (OAuth or PAT fallback) |
| `token.ts` | Reads/refreshes tokens from `Account` table |
| `common.ts` | Shared upsert helpers |

- **API:** `POST /api/sync` — triggered from Settings / repo UI via `SyncButton`
- Idempotent upserts: same external id → update, not duplicate

### Settings UI

- Shows which providers are configured
- Sync button with status feedback
- Integration health surfaced via `/api/health`

## How

**Token reuse (D5):** The same OAuth token from sign-in drives import — no separate PAT setup unless ADO OAuth is unavailable, in which case `AZURE_DEVOPS_PAT` is a fallback (enterprise AI pattern).

**Entra token refresh:** `token.ts` uses the refresh grant when the access token expires, using `AUTH_MICROSOFT_ENTRA_ID_SECRET`.

**Source tracking:** Imported rows get `source: GITHUB | AZURE_DEVOPS` and `externalId` / `externalRef` for stable matching on re-sync.

## Why

- **Zero extra credentials** when OAuth works — lowers friction for daily use.
- **Repo scope on GitHub** — needed to list private repos and issues assigned to the user.
- **ADO resource scope** — `499b84ac-…/user_impersonation` is the well-known Azure DevOps API audience.
- **PAT fallback** — enterprise environments sometimes block OAuth to ADO; PAT keeps sync working.

## What next (from this phase)

Phase 04 uses imported work item descriptions as RAG context and mirrors everything into the knowledge graph.

## What's left from this phase

| Item | Status |
| --- | --- |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | Must be set in `.env` for GitHub sign-in |
| `AUTH_MICROSOFT_ENTRA_ID_SECRET` | Still empty in local `.env` — blocks Entra sign-in |
| Scheduled auto-sync | Manual button only; no cron / webhook |
| GitHub PR / commit linking | Issues sync only; no PR or commit import |
| ADO wiki / PR sync | Work items only |
| Token expiry UX | No in-app prompt to re-authenticate when refresh fails |
| Multi-org ADO | Single `AZURE_DEVOPS_ORG` env var |
