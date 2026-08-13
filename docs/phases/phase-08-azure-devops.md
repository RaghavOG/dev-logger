# Phase 08 — Azure DevOps-first features

**Status:** Done

## What was built

### Richer ADO sync

- Imports **team projects** as first-class repos (work items always have a project home)
- Imports **git repositories** under `project/repo` naming
- Pulls **300 work items** assigned to `@Me` with full metadata:
  - State, type, iteration path, area path, priority, tags
- Links work items to their ADO project repo automatically

### My Work page (`/work`)

- Kanban board: Open · In progress · Done
- Filter by project, active-only toggle
- Shows ADO id (`#12345`), native state, sprint/iteration, priority, tags
- **Log work** → jumps to Today with work item pre-selected
- **Open in ADO** → direct link to work item editor
- Sync button and link to org

### Daily log ADO integration

- **Link ADO item** — paste `#12345` or dev.azure.com URL; fetches from API if not local
- Work item picker shows `#id` and ADO type (Bug, User Story, etc.)
- ADO-focused quick starters (ADO item, Sprint planning)
- URL param `/?workItemId=…` from My Work board

### Settings & repos

- Settings panel: org name, counts, auth method (OAuth/PAT), sync button
- Repos list shows **ADO** badge on synced projects/repos

## How

| Layer | Files |
| --- | --- |
| ADO client | `src/lib/ado/client.ts` |
| Sync | `src/server/services/sync/azure-devops.ts` |
| Service | `src/server/services/ado.service.ts` |
| API | `GET /api/ado`, `POST /api/ado/lookup` |
| UI | `my-work-view.tsx`, `ado-work-item-linker.tsx` |
| Schema | `WorkItem.projectName`, `adoState`, `adoType`, `iterationPath`, `areaPath`, `priority`, `adoTags` |

## Why

Most enterprise devs live in Azure DevOps — bugs, user stories, sprints, and boards.
DevLogger should meet them where they work: sync assigned items, log against `#id`,
and recall work later via Ask without re-typing ticket context.

## What next

| Feature | Notes |
| --- | --- |
| Push status back to ADO | Update `System.State` when marking done in DevLogger |
| Sprint summary | "5 items closed this iteration" on dashboard |
| Pull request import | Link commits/PRs to logs |
| WIQL customization | User-defined queries in settings |
| Iteration picker | Filter My Work by current sprint only |

## What's left

- Run `npm run db:push` for new WorkItem columns
- Status sync to ADO not implemented (read-only from ADO today)
- Duplicate WIQL queries on sync (idempotent upsert, but redundant API calls)
