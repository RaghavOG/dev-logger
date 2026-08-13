# Data model (PostgreSQL / Prisma)

Schema: `prisma/schema.prisma`. Client generated to `src/generated/prisma`
(Prisma 7 `prisma-client` generator; requires the `@prisma/adapter-pg` driver
adapter at runtime).

## Entity relationship overview

```
User ─┬─< Account            (Auth.js OAuth accounts, stores tokens)
      ├─< Session            (unused at runtime — JWT strategy — kept for adapter compat)
      ├─< Repo ─┬─< LogEntry
      │         ├─< WorkItem
      │         └─< Note
      ├─< WorkItem ─< LogEntry (a log can reference the item it advanced)
      ├─< LogEntry
      └─< Note
```

Everything is scoped by `userId`; every service call filters on it, so one
user can never read another user's data.

## Models

### `User`, `Account`, `Session`, `VerificationToken`

Standard Auth.js shapes. `Account` matters most: the Prisma adapter persists
`access_token`, `refresh_token`, and `expires_at` per provider there — the
sync feature reads these to call GitHub / Azure DevOps on the user's behalf.

### `Repo`

A repository the developer works in.

| Field | Notes |
| --- | --- |
| `name` | Unique per user (`@@unique([userId, name])`). Imported GitHub repos use `owner/name`, ADO repos use `project/name` to avoid collisions |
| `source` | `MANUAL` \| `GITHUB` \| `AZURE_DEVOPS` |
| `externalId` | Stable id in the source system, used for idempotent re-imports |
| `description`, `url` | Optional metadata shown in the UI |

### `WorkItem`

A bug, user story, or task.

| Field | Notes |
| --- | --- |
| `type` | `BUG` \| `STORY` \| `TASK` |
| `status` | `OPEN` \| `IN_PROGRESS` \| `DONE` |
| `description` | Full context from the source system (issue body / story description, HTML stripped for ADO) — this is what makes "did I solve a related bug?" answerable |
| `embedding` | `Float[]` — embedding of `title + description`, re-computed only when content changes |
| `source` + `externalRef` | `@@unique([userId, source, externalRef])` makes imports idempotent (`owner/repo#123` for GitHub, work item id for ADO, `null` for manual) |
| `repoId` | Nullable; ADO items link only when their project maps to exactly one repo |

### `LogEntry`

One unit of "what I did".

| Field | Notes |
| --- | --- |
| `date` | `@db.Date` — the day the work happened, not when it was logged (backfilling allowed) |
| `content` | Free text, max 5000 chars |
| `tags` | `String[]`, lowercased on write |
| `embedding` | `Float[]` embedding of the content |
| `repoId`, `workItemId` | Optional links; `onDelete: SetNull` so deleting a repo keeps the history |

### `Note`

Repo-wise documentation (architecture notes, runbooks, decisions).
Same shape idea as `LogEntry` but with `title` + long `content`
(max 20k chars) and an `updatedAt`. Re-embedded only when title/content
actually changed.

## Why embeddings live in Postgres as `Float[]`

Considered options:

1. **pgvector** — proper ANN indexing, but Prisma has no first-class support
   (raw SQL + `Unsupported` columns) and it complicates local/hosted setup.
2. **Neo4j vector index** — would make Neo4j load-bearing; we want it optional.
3. **A separate vector DB** — a whole extra service for a personal tool.
4. **`Float[]` scalar list + cosine in Node** ← chosen.

Rationale: a single developer produces at most a few thousand entries per
year. Ranking ≤500 vectors of ~1.5k dims in JS takes single-digit
milliseconds — an index buys nothing at this scale, and this keeps the stack
at "any Postgres works". The ranking helper (`lib/similarity.ts`) is pure, so
swapping to pgvector later only touches the retrieval functions.

API payloads always `omit: { embedding: true }` so vectors never travel to
the browser.

## Migrations

- `npm run db:migrate` — dev (creates/updates schema, generates client)
- `npm run db:deploy` — production (`prisma migrate deploy`)
- `prisma.config.ts` (project root) supplies `DATABASE_URL` to the CLI —
  Prisma 7 no longer auto-loads `.env`, hence the explicit `dotenv/config`
  import there.
