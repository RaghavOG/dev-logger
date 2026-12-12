# Auto-import (GitHub / Azure DevOps sync)

Module: `src/server/services/sync/`. Triggered by `POST /api/sync`
(the "Import from GitHub / Azure DevOps" button on the Repos page).

This mirrors enterprise AI source-connector idea at personal scale: use the
OAuth token the user already granted at sign-in to pull their repos and the
work assigned to them, and store that context where the RAG layer and the
knowledge graph can use it.

## Flow

```
POST /api/sync
  → runSync(userId)                       (sync/index.ts)
      → getProviderTokens(userId)         (sync/token.ts — reads Account rows,
      │                                    refreshes expired Entra tokens)
      ├─ github token?  → syncGithub()    (sync/github.ts)
      └─ entra token?   → syncAzureDevops() (sync/azure-devops.ts,
                                           requires AZURE_DEVOPS_ORG)
  → [{ provider, repos, workItems, error? }]   per-provider report
```

Providers sync independently — one failing (expired token, missing consent)
doesn't block the other; the error lands in that provider's report and the
UI shows it inline.

## GitHub (`sync/github.ts`)

Uses the REST API with the sign-in token (`repo` scope):

- **Repos**: `GET /user/repos?sort=pushed` (paginated, up to 300) →
  upserted with `source: GITHUB`, `externalId: repo.id`,
  `name: full_name` ("owner/repo" avoids name collisions across orgs).
- **Issues**: `GET /issues?filter=assigned&state=all` → the issues assigned
  to the user across every repo they can see. Pull requests are skipped.
  - `externalRef`: `owner/repo#number`
  - type heuristic from labels: contains "bug" → `BUG`; "story" /
    "feature" / "enhancement" → `STORY`; else `TASK`
  - state: `closed` → `DONE`, else `OPEN`
  - the issue **body** becomes `WorkItem.description` (the searchable context)
  - linked to the repo when it was imported in the same run

## Azure DevOps (`sync/azure-devops.ts`)

Uses `dev.azure.com/{AZURE_DEVOPS_ORG}` with the Entra token
(ADO `user_impersonation` scope):

- **Repos**: `GET /_apis/git/repositories` → upserted as
  `project/repoName`, `source: AZURE_DEVOPS`.
- **Work items**: WIQL query `WHERE [System.AssignedTo] = @Me ORDER BY
  ChangedDate DESC` (top 200), then `workitemsbatch` for fields.
  - type mapping: `Bug` → `BUG`; `User Story` / `Product Backlog Item` /
    `Feature` / `Epic` → `STORY`; else `TASK`
  - state mapping: Active/Doing/In Progress/Committed → `IN_PROGRESS`;
    Resolved/Closed/Done/Completed/Removed → `DONE`; else `OPEN`
  - `System.Description` is HTML → stripped to plain text (`htmlToText`)
    before storing/embedding
  - repo linking: ADO work items belong to *projects*, not repos, so an
    item is linked only when its project maps to exactly one imported repo
    (anything else would be a guess).

## Idempotency and embedding cost control

`upsertSyncedWorkItem` (`sync/common.ts`) is keyed on the unique
`(userId, source, externalRef)` and **re-embeds only when the title or
description actually changed** — re-running sync daily costs zero embedding
calls for unchanged items. Repos are matched by `(source, externalId)`
first, then by name (so a manually-created repo gets adopted by the import
rather than duplicated).

Both upserts mirror into Neo4j through the same `graph.service` writers used
by manual creation.

## Limits and known trade-offs

- GitHub `/issues?filter=assigned` returns issues from repos the token can
  see; org-level SSO restrictions may hide some — the report will simply
  show fewer items.
- Sync is synchronous within the request (Vercel `maxDuration = 60`). Fine
  for personal volumes; a queue is the upgrade path if it ever isn't.
- ADO WIQL is capped at 200 most-recently-changed items per run.
