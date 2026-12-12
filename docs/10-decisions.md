# Design decisions (ADR-style)

The reasoning behind every significant choice, in the order they were made.

---

## D1 — Postgres as source of truth, Neo4j as derived mirror

**Context.** The product needs both relational queries (timelines, filters,
counts) and graph exploration/visualization.
**Decision.** All writes land in Postgres; Neo4j receives best-effort,
idempotent mirrors. Graph failures log a warning and never fail a request.
**Why.** A personal logger must never lose a day's entry because a graph DB
is down. Neo4j can always be rebuilt from Postgres; the reverse is not true.
This mirrors enterprise AI, where Postgres holds metadata and Neo4j/Vespa are
derived stores.
**Consequence.** Graph can be briefly stale/incomplete; acceptable for a
visualization/exploration feature.

## D2 — Embeddings as `Float[]` columns + in-process cosine (no vector DB)

**Context.** Semantic recall over logs/notes/stories needs vectors.
**Options.** pgvector, Neo4j vector index, dedicated vector DB, plain arrays.
**Decision.** `Float[]` on the row, cosine ranking in Node
(`lib/similarity.ts`), candidates capped (500 logs / 200 notes / 100 items).
**Why.** Personal scale: a few thousand vectors rank in milliseconds; ANN
indexes add setup cost for zero perceived benefit. Keeps "any Postgres"
compatibility (pgvector needs the extension enabled). The ranking function
is pure, so a pgvector swap later touches only the retrieval code.

## D3 — Dual retrieval for Ask (semantic + structured)

**Context.** Questions range from fuzzy ("did I fix something like this?")
to aggregate ("how much did I do in repo X and when?").
**Decision.** The prompt always contains: cosine-ranked logs/notes/story
details **and** structured facts (full work-item list, per-repo stats from
`groupBy`).
**Why.** Taken directly from enterprise AI Q&A agent, which pairs Cypher
tools with semantic search — embeddings alone cannot count or date-bound.
**Consequence.** Slightly larger prompts; budgets per section keep it in
small-model context windows.

## D4 — JWT sessions with the Prisma adapter (not DB sessions)

**Decision.** `strategy: "jwt"`; adapter persists only users + OAuth
accounts.
**Why.** (a) No session-table read per request in serverless; (b) no need
for Edge-compatible Prisma in middleware — in fact no middleware at all:
pages guard via the server layout, APIs via `requireUserId()`. Account rows
are still needed because sync reads OAuth tokens from them.

## D5 — Reuse sign-in OAuth tokens for import (no PATs)

**Context.** "Auto fetch user stories and repos, like enterprise AI does, using
the token available."
**Decision.** Request extra scopes at sign-in (GitHub `repo`; Entra
`offline_access` + ADO `user_impersonation` when `AZURE_DEVOPS_ORG` is set)
and drive imports from the stored `Account` tokens, refreshing Entra tokens
with the refresh grant.
**Why.** Zero extra credentials to manage; permissions exactly match the
signed-in human. enterprise AI instead uses org-level PATs (`AZURE_DEVOPS_KEYS`)
— right for a server syncing many projects, wrong for a personal tool.
**Consequence.** An Entra access token has one audience, so the ADO scope
is requested alongside OIDC scopes; the id_token still authenticates login
while the access token targets ADO. GitHub `repo` scope is broad (GitHub
classic OAuth has no finer read-only issues scope).

## D6 — Idempotent sync keyed on `(userId, source, externalRef)`

**Decision.** Work items unique on that triple; repos matched by
`(source, externalId)` then by name; re-embedding only on content change.
**Why.** Sync must be safely re-runnable (the button can be pressed daily).
Name-matching lets a manually created repo be "adopted" by the importer
instead of duplicated. Content-change gating keeps embedding costs at zero
for unchanged items — the same reasoning behind enterprise AI incremental
syncs.

## D7 — Services layer free of framework types

**Decision.** Route handlers do auth + Zod parsing + JSON shaping; services
take plain typed inputs and know nothing about Next.js.
**Why.** Testability and portability (the services could back a CLI or a
queue worker unchanged), and it keeps each route handler ~10 lines.

## D8 — Uniform error envelope via one wrapper

**Decision.** `withErrorHandling()` maps `UnauthorizedError` → 401,
`ZodError` → 400 (with issues), unknown → 500, and is applied to every
route.
**Why.** One place to change error policy; handlers stay pure happy-path.

## D9 — Graceful degradation as a feature-detection pattern

**Decision.** `isNeo4jConfigured()` / `isLlmConfigured()` gate optional
subsystems; clients return `null`/`[]` rather than throwing; the UI explains
what is missing (Graph page 503 hint, Ask error message, sign-in page with
no providers).
**Why.** The app should be try-able with just Postgres + one OAuth app, and
each integration should light up independently as env vars are added.

## D10 — Prisma 7 with driver adapter and generated client in `src/generated`

**Context.** Prisma 7 changed defaults: no client in `node_modules`,
driver adapters required, CLI config via `prisma.config.ts` (no automatic
`.env` loading).
**Decision.** Follow the new defaults: `prisma-client` generator →
`src/generated/prisma` (gitignored), `@prisma/adapter-pg`, `dotenv/config`
in `prisma.config.ts`, `postinstall: prisma generate` for Vercel.

## D11 — CSS-only design system and motion (no UI/animation libraries)

**Decision.** Hand-rolled tokens + primitives (`.card`, `.btn-primary`,
`.skeleton`, `.stagger`, …) in `globals.css`; keyframe animations with an
ease-out-quint curve; `prefers-reduced-motion` support. No shadcn, no
framer-motion, no icon package (inline SVGs).
**Why.** The surface area is five pages — a component library adds more
config than it saves; CSS animations are cheaper than JS-driven ones, work
with server components, and keep the dependency tree (and bundle) small.

## D12 — Full-graph fetch for visualization (no pagination yet)

**Decision.** One Cypher round-trip returns the user's entire subgraph.
**Why.** Personal graphs are small (≤ a few thousand nodes); the enterprise AI
edge-first pagination pattern is the documented upgrade path if needed.

## D13 — Client components own their data with plain fetch + useState

**Decision.** No TanStack Query / SWR; a 20-line typed `api()` helper.
**Why.** Each view has one load + a `refresh()` after mutations; cache
invalidation, retries, and background refetching would be dead weight at
this size. Easy to introduce later without restructuring.
