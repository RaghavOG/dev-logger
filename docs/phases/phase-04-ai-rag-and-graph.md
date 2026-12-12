# Phase 04 — AI query, embeddings & knowledge graph

**Status:** Done (optional integrations degrade gracefully)

## What was built

### Embeddings & similarity

- On create/update: logs, notes, and work items get embedded via OpenAI-compatible API
- `src/lib/similarity.ts` — cosine ranking in Node
- Candidate caps in query service (500 logs / 200 notes / 100 work items) keep latency predictable

### Ask / RAG (`src/server/services/query.service.ts`)

- **Dual retrieval (D3):** semantic chunks + structured facts (repo stats, work-item lists, date bounds)
- **API:** `POST /api/query` — question, optional `repoId`, model id, `conversationId`
- Grounded answers with cited sources in response JSON
- Keyword fallback when LLM is not configured

### Multi-LLM (`src/lib/ai/models.ts`, `src/lib/ai/client.ts`)

- Registry supports `OPENAI_*`, `LITELLM_*`, and `LLM_*` env aliases (enterprise AI style)
- `GET /api/models` — list chat and embedding models for UI picker
- Ask page model selector

### Persistent conversations (Phase 04b)

- `Conversation` + `ChatMessage` Prisma models
- `conversation.service.ts` — create thread, append messages, list/delete
- APIs: `/api/conversations`, `/api/conversations/[id]`
- Ask UI sidebar with thread history and follow-up context

See `docs/07-rag-query.md`, `docs/11-multi-llm.md`, `docs/12-conversations.md`.

### Knowledge graph

- `src/lib/neo4j.ts` — driver singleton
- `src/server/services/graph.service.ts` — idempotent `MERGE` for User, Repo, WorkItem, LogEntry, Note, Tag nodes and relationships
- **API:** `GET /api/graph` — nodes + edges for visualization
- **UI:** `/graph` with `react-force-graph-2d`

Neo4j is **best-effort** — if unset, graph page shows empty state; writes never fail because of graph errors.

## How

```
User question
     │
     ▼
query.service.ts
     ├── structured: Prisma groupBy / filters
     ├── semantic: embed question → cosine rank logs/notes/items
     └── prompt assembly → LLM chat completion
     │
     ▼
Save assistant message + sources to ChatMessage
     │
     ▼
Return answer + citations to Ask UI
```

Graph writes happen on entity create/update/delete in respective services, not in the query path.

## Why

- **enterprise AI inspiration** — dual retrieval beats pure RAG for questions like "how many bugs did I close in Q2?"
- **LiteLLM gateway** — one OpenAI SDK pointed at `LITELLM_BASE_URL` routes to gpt-4o-mini, gpt-5-nano, etc. without code changes
- **Conversation persistence** — follow-ups ("tell me more about the second one") need prior turns in context
- **Neo4j mirror** — exploration and future Cypher queries; Postgres remains rebuild source

## What next (from this phase)

Phase 05 added dashboard analytics and cross-cutting product features; Phase 06 focused on getting users to log daily so Ask has rich history to query.

## What's left from this phase

| Item | Notes |
| --- | --- |
| Neo4j rebuild job | No admin command to full-resync graph from Postgres |
| Streaming responses | Ask returns full JSON; no SSE token stream |
| Embedding backfill | No script to embed existing rows missing vectors |
| Graph query in Ask | Visualization only; Ask does not run Cypher |
| Rate limiting / cost caps | No per-user LLM budget |
| Conversation search | List threads only; no search within history |
| RAG evaluation | No golden-set tests for answer quality |
