# Phase 01 — Scaffold & architecture

**Status:** Done

## What was built

- Next.js 16 App Router project (`dev-logger/`) with TypeScript and Tailwind CSS v4
- Layered folder structure separating UI, API routes, and domain services
- Central env validation (`src/lib/env.ts`) with graceful degradation for optional integrations
- Prisma 7 + PostgreSQL as the primary datastore
- Auth.js v5 (NextAuth beta) wired with Prisma adapter
- Documentation set in `docs/` (01–12) describing product, architecture, and decisions
- `.env.example` documenting every integration point

## How

```
src/
  app/           → pages + route handlers (thin)
  components/    → client UI
  server/
    services/    → business logic (logs, repos, query, sync, graph…)
    api-utils.ts → auth guard, error helpers
  lib/           → prisma, neo4j, ai client, env, similarity
  types/         → shared DTOs for API ↔ UI
```

**Request flow:** Page or `fetch` → `/api/*` route → `requireUserId()` → service → Prisma (and optionally Neo4j / OpenAI) → JSON response.

**Clean-code rule:** Route handlers do not contain business logic. All writes go through services so graph sync, embeddings, and validation stay in one place.

## Why

- **Next.js App Router** — server components for auth-gated layouts, client components only where interactivity is needed; deploys cleanly to Vercel.
- **Service layer** — mirrors enterprise AI separation of connectors, storage, and query agents; makes RAG and sync testable without HTTP.
- **Postgres first** — personal journal data must never depend on Neo4j or an LLM being up (see `docs/10-decisions.md` D1).
- **Document as we build** — the `docs/` folder captures *why*, not just *what*, so future you (or a teammate) can extend without re-reading every file.

## What next (from this phase)

Phase 02 implemented the schema and CRUD APIs on top of this skeleton.

## What's left from this phase

| Item | Notes |
| --- | --- |
| Prisma migrations folder | Schema exists; no checked-in `prisma/migrations/` yet — run `npm run db:migrate` to create history |
| CI pipeline | No GitHub Actions for lint / build / test |
| ESLint strictness | Default Next.js config only |
| Empty-string env handling | `.env` with `AUTH_*=""` fails Zod at build time; use unset vars or placeholder values |
