# Overview

## The problem

A developer in a company works across several repos over months. They fix
bugs, deliver user stories, make decisions, and learn repo-specific gotchas —
and six months later none of it is findable. Standups, appraisals, and
"didn't we fix something like this before?" moments all suffer.

## What DevLogger does

1. **Log daily work** — short free-text entries pinned to a date, optionally
   linked to a repo, a work item (bug / user story / task), and tags.
2. **Keep repo-wise notes** — longer documents about a repo: architecture,
   runbooks, decisions, gotchas.
3. **Track work items** — bugs, stories, and tasks with status, either
   created manually or auto-imported from GitHub / Azure DevOps with their
   full descriptions as context.
4. **Auto-import** — one click pulls your repositories and the issues /
   work items assigned to you, reusing the OAuth token from sign-in.
5. **Ask questions later** — "what work have I done in this repo?",
   "did I solve a related bug?", "summarize my last quarter". Answers are
   grounded in your own history and cite sources.
6. **See the knowledge graph** — an interactive force-directed view of how
   you, your repos, work items, logs, notes, and tags connect.

## User flows

### Daily logging
Sign in → Daily log page → write what you did → pick repo / work item
(or create one inline) → tag → save. The entry is embedded for semantic
search and mirrored into the knowledge graph.

### Repo knowledge
Repos page → open a repo → three tabs: **Logs** (everything you did there),
**Work items** (with status you can flip), **Notes** (documents you write).

### Recall
Ask page → type a question, optionally scoped to one repo → answer with the
log entries / notes / stories it was based on.

## Inspiration: enterprise AI

The architecture deliberately borrows proven patterns from the `enterprise AI`
project (an enterprise "enterprise AI" that syncs sources into a search index and
builds Neo4j knowledge graphs):

| enterprise AI pattern | DevLogger adaptation |
| --- | --- |
| Postgres for records + Neo4j for graph | Same split; Postgres is source of truth |
| Idempotent `MERGE` graph writers with stable ids | `graph.service.ts` mirrors every entity with `MERGE` on `id` |
| Dual retrieval: structured (Cypher/SQL) + semantic (embeddings) | `query.service.ts` combines repo stats + work-item lists with cosine-ranked logs/notes |
| LiteLLM as an OpenAI-compatible gateway | Single OpenAI SDK client with a configurable `OPENAI_BASE_URL` |
| Source connectors that sync repos/work items using OAuth tokens | `sync/` module imports GitHub and Azure DevOps data with the sign-in token |
| Best-effort side-effects that never break the main write path | All Neo4j writes catch and log failures instead of throwing |
