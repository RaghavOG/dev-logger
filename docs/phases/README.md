# DevLogger build phases

This folder is a **build journal**: what was built, how, why, what comes next,
and what is still left. It complements the technical docs in the parent
`docs/` folder (architecture, RAG, auth, etc.) with a **timeline and roadmap**
view.

## Phase map

| Phase | Title | Status |
| --- | --- | --- |
| [01](./phase-01-scaffold-and-architecture.md) | Scaffold & architecture | Done |
| [02](./phase-02-data-layer-and-apis.md) | Data layer & REST APIs | Done |
| [03](./phase-03-auth-and-integrations.md) | Auth & GitHub / ADO sync | Done (needs OAuth secrets) |
| [04](./phase-04-ai-rag-and-graph.md) | AI query, embeddings & knowledge graph | Done (optional deps) |
| [05](./phase-05-product-features.md) | Dashboard, search, export, settings | Done |
| [06](./phase-06-engagement-retention.md) | Engagement & retention UX | Done |
| [07](./phase-07-whats-left-and-next.md) | What's left & recommended next steps | Ongoing |
| [08](./phase-08-azure-devops.md) | Azure DevOps-first features | Done |

## Current snapshot (Jul 2026)

**Working end-to-end when configured:**

- Sign in (GitHub and/or Microsoft Entra ID)
- Daily logging on **Today** with repo / work-item / tag linking
- Repo workspaces (logs, work items, notes)
- One-click sync from GitHub and Azure DevOps
- Semantic **Ask** with persistent chat threads and model picker
- Knowledge graph visualization (Neo4j)
- Dashboard stats, full-text search, JSON export, health check
- Streaks, milestones, and nudges to bring users back daily

**Not yet production-ready:**

- No Prisma migration history checked in (`db:push` only so far)
- Production build fails if `.env` has empty strings for auth vars (Zod `min(1)`)
- GitHub / Entra OAuth secrets still need to be filled for your environment
- No automated tests
- No email / push reminders for streaks

## How to read these docs

Each phase file follows the same structure:

1. **What** — features and deliverables
2. **How** — stack, key files, patterns
3. **Why** — design rationale (often referencing ai-cortex)
4. **What next** — natural follow-ups from that phase
5. **Left** — gaps known at the time of writing

For deep technical detail on any topic, see the numbered docs in
[`../README.md`](../README.md).
