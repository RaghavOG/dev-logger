# Architecture

## Stack

- **Next.js 16** (App Router, TypeScript, React 19) — one deployable unit,
  Vercel-ready.
- **PostgreSQL + Prisma 7** — primary store (users, repos, logs, notes,
  work items, auth accounts, embeddings).
- **Neo4j** — knowledge graph mirror (optional at runtime).
- **Auth.js v5** — GitHub + Microsoft Entra ID OAuth.
- **OpenAI SDK** — chat + embeddings, LiteLLM-compatible via base URL.

## Layering

The code is organized in strict layers; dependencies only point downward:

```
app/ (pages + API route handlers)      ← HTTP / UI boundary
        │
server/services/                        ← business logic (framework-free)
        │
lib/ (prisma, neo4j, ai, env)           ← infrastructure clients
```

### `src/lib` — infrastructure

| File | Responsibility |
| --- | --- |
| `env.ts` | Zod-validated view of all env vars; helpers like `isNeo4jConfigured()` |
| `prisma.ts` | Prisma client singleton with the `pg` driver adapter (Prisma 7 requirement), reused across hot reloads / lambda invocations |
| `neo4j.ts` | Lazy Neo4j driver singleton + `runCypher()` which returns `null` instead of throwing when the graph is down |
| `ai/client.ts` | OpenAI client singleton (`OPENAI_BASE_URL` → LiteLLM), `embedText()`, `chatCompletion()` |
| `similarity.ts` | Pure cosine-similarity ranking helpers |
| `api-client.ts` | Tiny typed `fetch` wrapper used by client components |

### `src/server` — domain

| File | Responsibility |
| --- | --- |
| `auth-helpers.ts` | `requireUserId()` — resolves the session or throws `UnauthorizedError` |
| `api-utils.ts` | `withErrorHandling()` — maps `UnauthorizedError` → 401, `ZodError` → 400, anything else → 500 |
| `services/repo.service.ts` | Repo CRUD |
| `services/work-item.service.ts` | Work item CRUD + status transitions |
| `services/log.service.ts` | Daily log entries: validate → embed → persist → graph-sync |
| `services/note.service.ts` | Repo notes with re-embedding only when content changes |
| `services/query.service.ts` | The RAG pipeline (see [07-rag-query.md](./07-rag-query.md)) |
| `services/graph.service.ts` | All Cypher: MERGE writers, node deletion, graph fetch |
| `services/sync/` | GitHub / Azure DevOps importers (see [06-sync.md](./06-sync.md)) |

### `src/app` — boundary

- `api/*/route.ts` — thin handlers: auth check → Zod parse → service call.
  No business logic lives in a route.
- `(app)/*` — authenticated pages (a server-side session guard in the group
  layout redirects to `/signin`).
- `signin/` — provider buttons using Auth.js server actions.

## Request flow example: creating a log entry

```
POST /api/logs
  → withErrorHandling
  → requireUserId()            (401 if no session)
  → createLogSchema.parse()    (400 on bad input)
  → log.service.createLog()
       ├─ embedText(content)          — best-effort, [] on failure
       ├─ prisma.logEntry.create()    — source of truth
       └─ graph.syncLogEntry()        — best-effort Neo4j MERGEs
  → 201 JSON (embedding omitted from payload)
```

## Principles applied

1. **Single source of truth** — Postgres. Neo4j and embeddings are derived
   data that can be rebuilt; their failures never fail a user write.
2. **Validation at the boundary only** — Zod schemas live next to the
   services and are parsed once in the route handler. Services trust their
   inputs.
3. **Services are framework-free** — no `NextRequest`/`NextResponse` below
   the route layer, so logic is unit-testable and portable.
4. **Uniform error handling** — one wrapper, consistent JSON error shape.
5. **Graceful degradation** — every optional integration (Neo4j, LLM, each
   auth provider) is feature-detected from env and the UI communicates what
   is missing instead of crashing.
6. **Idempotent side-effects** — graph writes are `MERGE`-based and keyed on
   stable Postgres cuids, so retries and re-syncs are safe.
