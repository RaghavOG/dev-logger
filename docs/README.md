# DevLogger documentation

DevLogger is a personal developer work journal with a knowledge graph and an
AI query layer. This folder documents everything: what it does, how it is
built (frontend and backend), and — importantly — *why* it is built this way,
including the reference patterns taken from the `enterprise AI` project.

> **MANDATORY DOCUMENTATION RULE FOR ALL AGENTS & DEVELOPERS:**
> Whenever you build, ship, or modify ANY feature, you MUST immediately document:
> 1. **What was built** (feature name, endpoints, components).
> 2. **Key files modified / created**.
> 3. **Why it was built this way** (the engineering thought process, trade-offs, and design rationale).
> Record these in both `docs/13-architecture-changelog-and-thought-process.md` and the appropriate `docs/phases/` file.

## Contents

| Doc | What it covers |
| --- | --- |
| [01-overview.md](./01-overview.md) | Product idea, features, user flows |
| [02-architecture.md](./02-architecture.md) | Layers, folder structure, request flow, clean-code principles |
| [03-data-model.md](./03-data-model.md) | Postgres schema, every model and field, embedding storage |
| [04-knowledge-graph.md](./04-knowledge-graph.md) | Neo4j graph model, MERGE writers, graph fetch, visualization |
| [05-auth.md](./05-auth.md) | Auth.js setup, GitHub + Microsoft Entra ID, sessions, token capture |
| [06-sync.md](./06-sync.md) | Auto-import of repos and user stories from GitHub / Azure DevOps |
| [07-rag-query.md](./07-rag-query.md) | The "Ask" pipeline: retrieval, prompt design, fallbacks |
| [08-frontend.md](./08-frontend.md) | Pages, components, design system, animation system |
| [09-deployment.md](./09-deployment.md) | Environment variables, Vercel deployment, migrations |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | **Contributor guide** — clone, env, run locally, troubleshoot |
| [10-decisions.md](./10-decisions.md) | ADR-style log of every significant design decision and its rationale |
| [11-multi-llm.md](./11-multi-llm.md) | Multi-model registry, LiteLLM, provider aliases, model picker |
| [12-conversations.md](./12-conversations.md) | Persistent chat threads, message storage, follow-ups |
| [13-architecture-changelog-and-thought-process.md](./13-architecture-changelog-and-thought-process.md) | **Complete system architecture, features built, and engineering thought process** |
| [14-vercel-deployment-and-standalone-guide.md](./14-vercel-deployment-and-standalone-guide.md) | **Standalone (Non-ADO) Setup & Vercel Deployment Guide** |
| [15-page-by-page-architecture.md](./15-page-by-page-architecture.md) | **Page-by-Page Architectural Guide** — What & how every route works (UI, APIs, services, DBs, RBAC) |
| [API_REFERENCE_SUMMARY.md](./API_REFERENCE_SUMMARY.md) | **API Reference (Short Summary)** — Quick cheat-sheet of all 21 REST endpoints |
| [API_SPECIFICATION_DETAILED.md](./API_SPECIFICATION_DETAILED.md) | **Detailed API Specification** — Complete schemas, side-effects, auth, and external APIs |

## Build phases (timeline & roadmap)

| Doc | What it covers |
| --- | --- |
| [phases/README.md](./phases/README.md) | Phase map, current snapshot, how to read |
| [phases/phase-01 … 07](./phases/) | What was built, how, why, what's next, what's left — per phase |

## Quick mental model

```
        sign in (GitHub / Microsoft)
                   │
                   ▼
   ┌────────────  UI  ─────────────┐
   │ Daily log · Repos · Ask · Graph │
   └───────┬───────────────┬───────┘
           │ REST           │
           ▼                ▼
     Route handlers    /api/query (RAG)
           │                │
           ▼                ▼
      Services  ──────  LLM (OpenAI / LiteLLM)
       │     │
       ▼     ▼
  Postgres  Neo4j
  (truth)   (knowledge graph, best-effort mirror)
```

Postgres is the source of truth. Neo4j is a *derived* mirror used for graph
queries and visualization. The LLM layer is optional; the app degrades to
keyword search when it is not configured.
