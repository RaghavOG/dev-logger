# Knowledge graph (Neo4j)

All graph code lives in `src/server/services/graph.service.ts` plus the
driver plumbing in `src/lib/neo4j.ts`.

## Graph model

Every node carries a `userId` property for scoping, and an `id` equal to the
Postgres cuid of the mirrored row — this is the *stable id* strategy borrowed
from enterprise AI `neo4j_writer.py` (their ids look like `{repo}::{path}`;
ours are simply the relational primary keys, plus `{userId}::tag::{name}`
for tags which have no Postgres table).

```
(:Developer {id, name, userId})
   ├─[:OWNS]──────────▶ (:Repo {id, name, userId})
   ├─[:WORKS_ON]──────▶ (:WorkItem {id, title, type, status, userId})
   ├─[:LOGGED]────────▶ (:LogEntry {id, date, snippet, userId})
   └─[:WROTE]─────────▶ (:Note {id, title, userId})

(:LogEntry)─[:IN_REPO]──▶(:Repo)
(:LogEntry)─[:ABOUT]────▶(:WorkItem)
(:WorkItem)─[:BELONGS_TO]▶(:Repo)
(:Note)────[:DOCUMENTS]─▶(:Repo)
(:LogEntry|:Note)─[:TAGGED]▶(:Tag {id, name, userId})
```

`LogEntry.snippet` stores only the first 120 characters — the graph is a
*map*, not a store; full content stays in Postgres.

## Write path: idempotent, best-effort

Every writer is a `MERGE` keyed on `id`, so syncing the same entity twice is
a no-op update, and relationships are `MERGE`d too:

```
MERGE (l:LogEntry {id: $id})
SET   l.date = $date, l.snippet = $snippet, l.userId = $userId
WITH  l
MERGE (d:Developer {id: $userId})
MERGE (d)-[:LOGGED]->(l)
```

Crucially, `runCypher()` **never throws** — if Neo4j is unconfigured or
unreachable it logs a warning and returns `null`. This is a deliberate
design decision: the primary write (Postgres) must succeed regardless of
graph health. Deletions mirror with `DETACH DELETE`.

The `Developer` node is (re)synced on every sign-in via an Auth.js
`events.signIn` hook.

## Read path: one query, client-side shaping

`fetchGraph(userId)` pulls the user's whole subgraph in a single query:

```
MATCH (n {userId: $userId})
OPTIONAL MATCH (n)-[r]->(m {userId: $userId})
RETURN n, r, m
```

and reshapes it into `{ nodes: [{id, label, name}], links: [{source,
target, type}] }` — exactly the format `react-force-graph-2d` consumes.
Nodes are deduplicated in a `Map`, links in a `Set` keyed
`source|type|target`. For a personal graph (hundreds to low thousands of
nodes) a full fetch is simpler and fast enough; pagination (enterprise AI
edge-first `GET /graph` pattern) is the known upgrade path if it grows.

## Visualization

`src/components/graph-view.tsx` renders the graph with
`react-force-graph-2d` (dynamically imported, `ssr: false`, since it needs
`window`):

- node color by label (Developer indigo, Repo green, WorkItem red,
  LogEntry amber, Note sky, Tag violet) with a legend;
- node radius by importance (Developer > Repo > rest);
- labels drawn on canvas only when zoomed in (or for Developer/Repo) to
  keep large graphs readable;
- directional arrows + relationship type on link hover.

## Rebuilding the graph

Because Neo4j is derived data, wiping it is safe. Re-import (sync button)
restores repos/work items; logs and notes re-sync on their next write. A
bulk "rebuild graph from Postgres" endpoint is a straightforward future
addition — iterate every row and call the existing `sync*` writers.
