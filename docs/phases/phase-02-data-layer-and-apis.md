# Phase 02 — Data layer & REST APIs

**Status:** Done

## What was built

### Postgres schema (`prisma/schema.prisma`)

| Model | Purpose |
| --- | --- |
| `User`, `Account`, `Session`, `VerificationToken` | Auth.js |
| `Repo` | Project / repository workspace |
| `WorkItem` | Bug, story, or task (manual or imported) |
| `LogEntry` | Daily work journal entry |
| `Note` | Longer repo-scoped documents |
| `Conversation`, `ChatMessage` | Persistent Ask chat threads |

Enums: `WorkItemType`, `WorkItemStatus`, `ItemSource`, `ChatRole`.

Embeddings stored as `Float[]` on `LogEntry`, `Note`, and `WorkItem` — no pgvector extension required.

### REST APIs

| Endpoint | Service |
| --- | --- |
| `GET/POST /api/logs`, `DELETE /api/logs/[id]` | `log.service.ts` |
| `GET/POST /api/repos`, `GET/DELETE /api/repos/[id]` | `repo.service.ts` |
| `GET/POST /api/work-items`, `PATCH/DELETE …/[id]` | `work-item.service.ts` |
| `GET/POST /api/notes`, `PATCH/DELETE …/[id]` | `note.service.ts` |

All routes require an authenticated user (`requireUserId()` in `server/auth-helpers.ts`).

### UI — core logging

- **Today** page (`/`) — `DailyLog` component: compose, list, filter, delete entries
- **Repos** (`/repos`, `/repos/[id]`) — list repos, per-repo tabs for logs / work items / notes
- Shared badges (`TypeBadge`, `StatusBadge`, `TagBadge`) and `api-client.ts` wrapper

## How

**Log write path** (`log.service.ts`):

1. Validate and insert into Postgres
2. Best-effort: compute embedding via OpenAI-compatible API
3. Best-effort: `MERGE` node/edges into Neo4j via `graph.service.ts`

Failures in steps 2–3 are logged, never thrown — the log entry always saves.

**Date handling:** `LogEntry.date` is a `@db.Date` — the day work happened, not necessarily when it was typed.

**Unique constraint:** `WorkItem @@unique([userId, source, externalRef])` — manual items with `externalRef = null` may collide in Postgres (multiple nulls allowed in PG unique indexes, but worth watching).

## Why

- **REST over tRPC** — simple `fetch` from client components; easy to export/curl/debug.
- **Embeddings on row** — personal scale (thousands of vectors) ranks in-process with cosine similarity; no vector DB ops burden (D2 in `10-decisions.md`).
- **Work items as first-class** — links daily logs to bugs/stories for structured recall in Ask.
- **Separate Note model** — logs are atomic daily bullets; notes are durable repo knowledge.

## What next (from this phase)

Phase 03 added OAuth and auto-import so repos and work items populate without manual entry.

## What's left from this phase

| Item | Notes |
| --- | --- |
| Log editing | Only create + delete; no PATCH for log content |
| Bulk import / CSV | Export exists (`/api/export`); no import |
| pgvector upgrade path | Documented in D2; not implemented |
| WorkItem null `externalRef` uniqueness | Consider partial unique index for manual items |
