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
| [09](./phase-09-mcp-appraisal-openapi-and-enterprise.md) | MCP Server, Appraisal Exporter, OpenAPI & Enterprise Polish | Done |
| [10](./phase-10-llm-costing-quotas-and-admin-dashboard.md) | LLM Costing, Per-User Quotas & Admin Governance Deck | Done |

## Current snapshot (August 2026)

**Working end-to-end when configured:**

- **Enterprise Landing Page (`/`)** with 5-module live engine simulator.
- **Daily Work Logger (`/today`)** with auto-saved drafts, `@repo` / `#tag` autocomplete, and fast date toggles.
- **Model Context Protocol (MCP)** server with 14 tools & SHA-256 API keys for Cursor, VS Code, and Claude Desktop.
- **1-Click Appraisal Exporter (`/appraisal`)** generating quarterly promotion documents.
- **365-Day Activity Heatmap (`/stats`)** with month headers, weekday labels, and isolated horizontal scrolling.
- **OpenAPI 3.1.0 Specification** & interactive in-browser Swagger Explorer (`/api-docs`).
- **Morning Standup Generator (`/standup`)** with multi-format tabs and Copy Plain / Copy Markdown buttons.
- Sign in via GitHub and/or Microsoft Entra ID corporate SSO.
- Knowledge graph visualization (Neo4j) with floating HUD controls.
- Dual RAG query engine (`pgvector` + SQL) with source citations.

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
3. **Why** — design rationale (often referencing enterprise AI)
4. **What next** — natural follow-ups from that phase
5. **Left** — gaps known at the time of writing

For deep technical detail on any topic, see the numbered docs in
[`../README.md`](../README.md).
