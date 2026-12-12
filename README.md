# DevLogger

A personal work journal with a knowledge graph, built for developers. Log what
you do every day — bugs, user stories, tasks — organize notes per repo, import
your repos and assigned work items straight from GitHub or Azure DevOps, and
months later ask things like *"what have I done in this repo?"* or *"did I ever
fix a bug like this?"*.

> **Full documentation lives in [`docs/`](./docs/README.md)** — architecture,
> data model, knowledge graph design, auth, sync, the RAG pipeline, the
> frontend design system, deployment, and an ADR-style decision log.
>
> **New contributor?** See **[CONTRIBUTING.md](./CONTRIBUTING.md)** for step-by-step
> local setup (Postgres, auth, Azure DevOps, optional Neo4j/LLM).

## Features

- **Daily work log** — quick entries tied to a date, repo, work item, and tags.
- **Repo workspaces** — per-repo logs, notes/documents, and work items.
- **Work items** — bugs, user stories, and tasks with status tracking.
- **Auto-import** — one click pulls your repositories and assigned
  issues/work items from GitHub or Azure DevOps using the OAuth token from
  sign-in, including their full descriptions as searchable context.
- **Ask (RAG chat)** — persistent conversations stored in Postgres; follow-up
  questions use chat history + fresh retrieval; sources cited per reply.
- **Knowledge graph** — everything is mirrored into Neo4j
  (`Developer → Repo → WorkItem → LogEntry → Note → Tag`) and rendered as an
  interactive force-directed graph.
- **Dashboard** — activity charts, recent logs, repo stats, work-item breakdown.
- **Search** — semantic search across logs, notes, and work items.
- **Settings** — integration status, model list, export logs as Markdown/JSON.
- **Multi-LLM** — switch chat models in Ask (LiteLLM / OpenAI-compatible); named aliases from enterprise AI.

## Stack

| Concern   | Choice                                                       |
| --------- | ------------------------------------------------------------ |
| Framework | Next.js 16 (App Router, TypeScript), deployable on Vercel    |
| Database  | PostgreSQL via Prisma 7 (embeddings stored per row)          |
| Graph     | Neo4j (optional — the app degrades gracefully without it)    |
| Auth      | Auth.js v5 — GitHub + Microsoft Entra ID                     |
| LLM       | OpenAI SDK — point `OPENAI_BASE_URL` at LiteLLM to use any model |

## Architecture

```
src/
  auth.ts                     # Auth.js config (GitHub + Entra ID)
  lib/                        # infrastructure clients
    env.ts                    #   validated environment variables
    prisma.ts                 #   Prisma client (pg driver adapter)
    neo4j.ts                  #   Neo4j driver + safe query runner
    ai/client.ts              #   OpenAI/LiteLLM chat + embeddings
    similarity.ts             #   cosine ranking helpers
  server/
    auth-helpers.ts           # requireUserId()
    api-utils.ts              # uniform route error handling
    services/                 # all business logic lives here
      repo.service.ts
      work-item.service.ts
      log.service.ts
      note.service.ts
      query.service.ts        # RAG: semantic + structured retrieval → LLM
      graph.service.ts        # idempotent Neo4j MERGE writers + graph fetch
      sync/                   # GitHub / Azure DevOps importers
  app/
    api/                      # thin route handlers delegating to services
    (app)/                    # authenticated pages (daily log, repos, ask, graph)
    signin/
```

Routes are thin: validation with Zod at the boundary, logic in services,
graph writes are best-effort so Postgres stays the source of truth.

## Getting started

See **[CONTRIBUTING.md](../CONTRIBUTING.md)** for the full contributor setup
guide (Postgres, auth, Azure DevOps, troubleshooting).

Quick version:

1. **Install and configure**

   ```bash
   npm install
   cp .env.example .env   # then fill it in
   ```

2. **Database** — any Postgres (Neon, Supabase, Vercel Postgres, local):

   ```bash
   npm run db:migrate     # dev: creates the schema
   ```

3. **Auth** — set `AUTH_SECRET` (`npx auth secret`) and at least one provider:
   - GitHub OAuth app → callback `{origin}/api/auth/callback/github`
   - Entra ID app → callback `{origin}/api/auth/callback/microsoft-entra-id`

4. **Optional integrations**
   - **Neo4j**: set `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD`
     (Neo4j Aura free tier works).
   - **LLM**: set `OPENAI_API_KEY`, or point `OPENAI_BASE_URL` at a LiteLLM
     proxy and use its key/models.
   - **Azure DevOps import**: set `AZURE_DEVOPS_ORG` and grant the Entra app
     the Azure DevOps `user_impersonation` delegated permission.

5. **Run**

   ```bash
   npm run dev
   ```

## Deploying to Vercel

- Set all environment variables in the Vercel project.
- `postinstall` runs `prisma generate` automatically.
- Run migrations against your production DB with `npm run db:deploy`
  (locally with the prod `DATABASE_URL`, or in a CI step).

## How the "Ask" feature works

1. Your question is embedded (`OPENAI_EMBEDDING_MODEL`).
2. Logs, notes, and imported work-item descriptions are ranked by cosine
   similarity (with a keyword fallback when no LLM is configured).
3. Structured facts — per-repo activity stats and your work-item list — are
   added alongside the top matches.
4. The chat model answers grounded in that context and cites its sources.
