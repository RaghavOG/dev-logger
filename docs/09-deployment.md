# Deployment & configuration

## Environment variables

All env access goes through `src/lib/env.ts` (Zod-validated, parsed once).
Optional integrations are feature-detected; nothing crashes at boot because
a var is missing.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string (any provider: Neon, Supabase, Vercel Postgres, local) |
| `AUTH_SECRET` | yes | JWT signing secret (`npx auth secret`) |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | one provider | GitHub OAuth app; callback `{origin}/api/auth/callback/github` |
| `AUTH_MICROSOFT_ENTRA_ID_ID` / `_SECRET` / `_ISSUER` | one provider | Entra app registration; callback `{origin}/api/auth/callback/microsoft-entra-id`; issuer `https://login.microsoftonline.com/{tenant}/v2.0` |
| `AZURE_DEVOPS_ORG` | no | Enables ADO import; the Entra app needs the Azure DevOps `user_impersonation` delegated permission; users must re-login after changing |
| `NEO4J_URI` / `NEO4J_USERNAME` / `NEO4J_PASSWORD` | no | Knowledge graph (Neo4j Aura free tier works; `neo4j+s://` URIs supported) |
| `OPENAI_API_KEY` | no | Enables embeddings + the Ask feature |
| `OPENAI_BASE_URL` | no | Point at a LiteLLM proxy to use any model behind it |
| `OPENAI_CHAT_MODEL` | no | Default `gpt-4o-mini` |
| `OPENAI_EMBEDDING_MODEL` | no | Default `text-embedding-3-small` — **changing it invalidates stored embeddings** (dimensions differ); old rows simply score 0 until re-embedded |

## Local development

```bash
npm install                # postinstall runs prisma generate
cp .env.example .env       # fill in values
npm run db:migrate         # create schema (needs a reachable Postgres)
npm run dev
```

## Vercel

1. Import the repo, set all env vars in Project Settings.
2. Build works out of the box: `postinstall` → `prisma generate`, then
   `next build`.
3. Migrations are **not** run during build (correct for serverless — builds
   shouldn't touch prod DBs). Run them explicitly:
   `DATABASE_URL=<prod> npm run db:deploy` locally or as a CI step.
4. Function limits: `/api/query` and `/api/sync` declare
   `maxDuration = 60`.

Serverless notes already handled in code:

- Prisma client and Neo4j driver are `globalThis` singletons (safe across
  hot reloads and reused across warm lambda invocations).
- Prisma 7 uses the `pg` driver adapter — works on Vercel Node functions.
  For Neon over WebSockets, `@prisma/adapter-neon` is a drop-in swap in
  `src/lib/prisma.ts`.

## Provider setup checklists

**GitHub OAuth app** (Settings → Developer settings → OAuth apps):
- Homepage: your origin; callback: `{origin}/api/auth/callback/github`.
- The app requests `repo` scope at sign-in for the import feature.

**Entra ID app registration**:
- Web platform redirect URI `{origin}/api/auth/callback/microsoft-entra-id`.
- A client secret (Certificates & secrets).
- For ADO import: API permissions → Azure DevOps → `user_impersonation`
  (delegated) → grant consent.

## Operational behavior worth knowing

- Neo4j down → writes still succeed (graph mirror skipped, warning logged);
  `/api/graph` returns 503 and the Graph page shows a setup hint.
- No LLM key → logging/notes work (no embeddings), Ask falls back to
  keyword ranking for retrieval but needs the LLM for answering (clear
  error message returned).
- Only one auth provider configured → sign-in page shows just that button.
