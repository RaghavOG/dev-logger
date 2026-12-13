# DevLogger — Page-by-Page Architectural Guide

> Complete architectural reference for every route in DevLogger: **what** each page does, **how** developers and admins use it, and **which** components, APIs, services, and data stores power it.

---

## 1. Global App Router & Request Architecture

DevLogger uses **Next.js 16 App Router** with a split between public entry pages and the authenticated `(app)` shell (`src/app/(app)/layout.tsx`), protected by Edge JWT & RBAC middleware (`src/middleware.ts`).

```mermaid
flowchart TD
    Browser["Browser / User"] --> MW["src/middleware.ts (JWT + /admin RBAC)"]
    MW --> Public["Public Routes: /, /landing, /signin"]
    MW --> AppShell["(app)/layout.tsx + AppSidebar"]
    AppShell --> Pages["16 Authenticated App Pages"]
    Pages -->|"fetch via lib/api-client.ts"| API["src/app/api/* (withErrorHandling + Dual Auth)"]
    API --> Services["src/server/services/* (Ownership & Quota Guards)"]
    Services --> PG[("PostgreSQL (Neon, devlogger schema)")]
    Services --> Neo4j[("Neo4j Knowledge Graph (AuraDB)")]
    Services --> LLM["LLM Fallback Chain (OpenAI / Gateway / Groq / Gemini / Ollama)"]
    Services --> Ext["Azure DevOps & GitHub APIs"]
```

### Shared Architectural Patterns Across All `(app)` Pages
* **Server Wrapper + Client View**: Each `page.tsx` is a lightweight Server Component exporting metadata and mounting a dedicated Client Component (`src/components/*-view.tsx`).
* **Dual Authentication**: Browser pages use NextAuth v5 JWT sessions (`authjs.session-token`), while REST endpoints also accept `x-api-key` / `Authorization: Bearer dl_live_...` (`SHA-256` hashed).
* **Multi-Tenant Isolation (IDOR Prevention)**: Every service scopes queries by `userId` and validates foreign keys (`assertRepoOwnedByUser`, `assertWorkItemOwnedByUser`).
* **UTC Date Consistency**: All `@db.Date` columns are formatted via `formatUtcDate()` (`src/lib/date.ts`) to prevent timezone day-shifts.

---

## 2. Public & Authentication Pages

### `/` and `/landing` — Enterprise Landing & Interactive Command Deck
* **Files**: `src/app/page.tsx`, `src/app/landing/page.tsx`
* **What it is**: Public product showcase and interactive capability preview (Ask AI RAG, Daily Logging, Neo4j Graph, Quarterly Appraisal, MCP IDE Server).
* **How we use it**: Entry point for new engineers and stakeholders to explore platform capabilities and jump into `/today` or `/dashboard`.
* **Auth & Security**: Public (no session required); uses `copyToClipboard` (`src/lib/clipboard.ts`) for safe clipboard actions.

### `/signin` — Authentication Portal
* **File**: `src/app/signin/page.tsx`
* **What it is**: Server-rendered sign-in page displaying live integration badges (PostgreSQL + `pgvector`, Neo4j, Azure DevOps org) and configured OAuth/dev providers.
* **How we use it**: Engineers sign in via **Microsoft Entra ID** (corporate SSO + ADO OAuth token capture), **GitHub OAuth**, or (in non-production / `ENABLE_DEV_AUTH=true`) **1-Click Developer Login**.
* **Backend**: `src/auth.ts` (`NextAuth`, `PrismaAdapter`, JWT callbacks, `syncDeveloper` Neo4j node sync on sign-in).

---

## 3. Core Daily Workflow Pages

### `/today` — Daily Work Journal
* **Files**: `src/app/(app)/today/page.tsx` → `src/components/daily-log.tsx`, `src/components/mention-autocomplete.tsx`
* **What it is**: High-speed (<30s) daily engineering work logger with timeline grouping (`Today` + collapsible `Earlier` entries) and inline editing/deletion.
* **How we use it**:
  * Type `@repo`, `#ticket`, or `[[note` for live autocomplete (`GET /api/autocomplete`).
  * Auto-links `#10492` references to `WorkItem` records (even auto-ingesting live Azure DevOps items via `ado-<id>`).
  * Drafts auto-save locally so unfinished entries survive page reloads.
* **APIs & Services**: `GET/POST /api/logs`, `PATCH/DELETE /api/logs/[id]`, `GET /api/autocomplete` → `log.service.ts` → `embedTextWithQuota()` → PostgreSQL `LogEntry` + Neo4j `LogEntry` (`LOGGED`, `IN_REPO`, `ABOUT`, `TAGGED`).

### `/dashboard` — Velocity Dashboard
* **Files**: `src/app/(app)/dashboard/page.tsx` → `src/components/dashboard-view.tsx`, `src/components/dashboard-engagement-banner.tsx`, `src/components/weekly-recap-card.tsx`, `src/components/standup-card.tsx`
* **What it is**: Executive overview of engineering activity, streaks, weekly recap, top repositories, and today's standup preview.
* **How we use it**: Daily starting point to check streak status (nudging to `/today` if not logged yet), review weekly velocity, and copy a standup update in 1 click.
* **APIs & Services**: `GET /api/stats`, `GET /api/recap`, `GET /api/engagement`, `GET /api/standup` → `stats.service.ts`, `recap.service.ts`, `engagement.service.ts`.

### `/standup` — Morning Standup Generator
* **Files**: `src/app/(app)/standup/page.tsx` → `src/components/standup-view.tsx`
* **What it is**: Automated 3-section daily standup compiler (Yesterday / Today / Blockers) with Formatted, Markdown, and Plain Text views.
* **How we use it**: Open before daily standup, switch format if pasting into Slack/Teams/ADO, and copy with 1 click (`copyToClipboard`) or download `.md` (`GET /api/export?format=standup`).
* **APIs & Services**: `GET /api/standup`, `GET /api/export` → `recap.service.ts` (`buildStandupExport`).

---

## 4. Repositories, Work Items & Architecture Docs

### `/work` — Work Items & Azure DevOps / GitHub Tickets
* **Files**: `src/app/(app)/work/page.tsx` → `src/components/my-work-view.tsx`, `src/components/sync-button.tsx`
* **What it is**: Unified board/list for `STORY`, `BUG`, and `TASK` items across `MANUAL`, `AZURE_DEVOPS`, and `GITHUB` sources, including rich ADO metadata (acceptance criteria, repro steps, severity, comments, iteration path) and live PRs.
* **How we use it**: Trigger 1-click incremental sync (`POST /api/sync`), filter by project/iteration/status, inspect ADO ticket details, or create manual work items.
* **APIs & Services**: `GET/POST /api/work-items`, `PATCH/DELETE /api/work-items/[id]`, `GET /api/ado`, `GET /api/ado/lookup`, `POST /api/sync` → `work-item.service.ts`, `ado.service.ts`, `sync/azure-devops.ts`, `sync/github.ts`, `sync/common.ts` (SHA-256 `contentHash` skip + atomic `upsert`).

### `/repos` — Tracked Repositories
* **Files**: `src/app/(app)/repos/page.tsx` → `src/components/repos-view.tsx`
* **What it is**: Directory of tracked repositories showing log, note, and work-item counts, plus manual repo creation and GitHub/ADO sync trigger.
* **How we use it**: Add a repository manually (validated with `isSafeHttpUrl` to block `javascript:`/`data:` URLs) or import from GitHub/ADO, then click into any repo for deep context.
* **APIs & Services**: `GET/POST /api/repos`, `POST /api/sync` → `repo.service.ts` → PostgreSQL `Repo` + Neo4j `Repo` (`WORKS_ON`).

### `/repos/[id]` — Repository Detail, Notes & Wiki / `FLOW.md`
* **Files**: `src/app/(app)/repos/[id]/page.tsx` → `src/components/repo-detail.tsx`
* **What it is**: Four-tab workspace for a single repository:
  1. **Logs**: Chronological `LogEntry` feed scoped to this repo.
  2. **Work items**: Create, update status, or delete tickets linked to this repo.
  3. **Notes**: Architectural RFCs, runbooks, and gotchas stored with quota-tracked embeddings.
  4. **Wiki & `FLOW.md`**: AI-synthesized Repository Wiki and `FLOW-<repo>.md` Mermaid sequence/flowchart documents persisted in `RepoDocument` with 1-click `.md` download.
* **APIs & Services**: `GET/DELETE /api/repos/[id]`, `GET/POST /api/notes`, `GET/POST /api/repos/[id]/wiki` → `repo.service.ts`, `note.service.ts`, `wiki.service.ts`.

---

## 5. AI Search, Agentic RAG, Refine AI & Knowledge Graph

### `/search` — Hybrid Semantic & Lexical Search (RRF)
* **Files**: `src/app/(app)/search/page.tsx` → `src/components/search-panel.tsx`
* **What it is**: Global instant search across `LogEntry`, `Note`, and `WorkItem` records with kind filters (`ALL`, `log`, `note`, `workItem`) and race-condition-safe debounced queries (`searchSeqRef`).
* **How we use it**: Search by natural language ("redis connection timeout") OR exact ticket/symbol IDs (`#10492`). Hybrid **Reciprocal Rank Fusion (RRF)** (`k=60`) combines dense cosine similarity with BM25 lexical scoring.
* **APIs & Services**: `GET /api/search` → `search.service.ts` (`rankHybridRrf` in `src/lib/similarity.ts`).

### `/ask` — Agentic RAG Chat & Compacted Memory
* **Files**: `src/app/(app)/ask/page.tsx` → `src/components/ask-view.tsx`
* **What it is**: Multi-turn conversational AI assistant over your entire work history with persistent threads, model picker, repo filter, and live SSE streaming.
* **How we use it**:
  * Ask complex engineering questions ("Why did we switch JWT rotation in auth-service?").
  * Watch the live **Planner → Hybrid RRF Search → Evaluator → Composer** pipeline stream progress events over SSE (`POST /api/query/stream`) and return citation-backed answers.
  * Long threads automatically compact older turns into `Conversation.summary` (`compactConversationIfNeeded`) to stay fast and within token budgets.
* **APIs & Services**: `POST /api/query/stream`, `POST /api/query`, `GET/POST/PATCH/DELETE /api/conversations/*`, `GET /api/models` → `agentic-rag.service.ts`, `conversation.service.ts`, `query.service.ts`, `src/lib/ai/client.ts` (fallback chain + 60s circuit breaker).

### `/refine` — Refine AI (Idea → PRD → Blast Radius → Backlog)
* **Files**: `src/app/(app)/refine/page.tsx` → `src/components/refine-view.tsx`
* **What it is**: Guided 4-stage product & engineering planning workflow.
* **How we use it**:
  1. Enter a feature idea and optional target repository → generate **Clarifying Questions** + **Blast Radius** (hybrid memory + Neo4j `File`/`Symbol` dependencies).
  2. Provide answers/constraints → generate an **Engineering PRD** in Markdown.
  3. Draft concrete **Stories / Tasks / Bugs** with acceptance criteria.
  4. **Publish** drafted items directly into DevLogger `WorkItem` records (and Neo4j graph).
* **APIs & Services**: `POST /api/refine` → `refine.service.ts` + `code-graph.service.ts` + `search.service.ts`.

### `/graph` — Neo4j Knowledge Graph & Blast Radius Visualizer
* **Files**: `src/app/(app)/graph/page.tsx` → `src/components/graph-view.tsx`
* **What it is**: Interactive `react-force-graph-2d` canvas visualizing `Developer`, `Repo`, `WorkItem`, `LogEntry`, `Note`, `Tag`, `File`, and `Symbol` nodes with search, node-type filters, and HTML-escaped tooltips.
* **How we use it**: Explore how tickets, logs, notes, and tags interconnect; inspect node details; and query file/symbol dependency blast radius via `GET/POST /api/graph/blast-radius`.
* **APIs & Services**: `GET /api/graph`, `GET/POST /api/graph/blast-radius` → `graph.service.ts`, `code-graph.service.ts` → Neo4j AuraDB.

---

## 6. Analytics, Appraisal & Developer Tooling

### `/stats` — Activity Heatmap & Velocity Metrics
* **Files**: `src/app/(app)/stats/page.tsx` → `src/components/stats-view.tsx`, `src/components/activity-heatmap.tsx`
* **What it is**: 365-day UTC contribution heatmap, streak counters, top repositories, and work-item type distribution (`BUG` / `STORY` / `TASK`).
* **How we use it**: Track consistency, inspect daily log counts on hover (formatted in UTC to prevent day-shift), and review workload balance across repos.
* **APIs & Services**: `GET /api/stats`, `GET /api/engagement` → `stats.service.ts`, `engagement.service.ts`.

### `/appraisal` — Quarterly & Annual Appraisal Exporter
* **Files**: `src/app/(app)/appraisal/page.tsx` → `src/components/appraisal-view.tsx`
* **What it is**: Self-appraisal & promotion packet generator for `Q1`, `Q2`, `Q3`, `Q4`, or `FULL` year (computed with exact UTC boundaries).
* **How we use it**: Select year/quarter, review aggregated stories shipped, bugs resolved, project highlights, and blockers, then copy as Markdown or print to PDF.
* **APIs & Services**: `GET /api/appraisal` → `appraisal.service.ts` (`getQuarterDateRange`, `generateAppraisalPacket`).

### `/mcp` — MCP Server Setup & Personal API Key Manager
* **Files**: `src/app/(app)/mcp/page.tsx` → `src/components/mcp-view.tsx`, `src/components/api-keys-manager.tsx`
* **What it is**: Setup guide for Cursor, Claude Desktop, and VS Code MCP stdio integration (`src/mcp/index.ts`), plus personal `dl_live_...` API key management (`SHA-256` hashed).
* **How we use it**: Generate a scoped API key, copy the generated MCP JSON config (`DEVLOGGER_API_KEY`), and expose DevLogger tools directly inside your IDE.
* **APIs & Services**: `GET/POST /api/keys`, `DELETE /api/keys/[id]` → `api-key.service.ts`, `src/mcp/index.ts`.

### `/api-docs` — Interactive OpenAPI Explorer
* **Files**: `src/app/(app)/api-docs/page.tsx`
* **What it is**: Interactive browser UI generated from `src/lib/openapi.ts` with tag filtering, schema inspection, curl snippet copy, and 1-click Postman collection download (`/devlogger.postman_collection.json`).
* **How we use it**: Explore REST endpoints, test payloads in Postman/Bruno, and verify request/response contracts.
* **APIs & Files**: `GET /api/openapi`, `public/devlogger.postman_collection.json`.

---

## 7. Settings & Enterprise Admin

### `/settings` — System Settings, Quotas & Data Export
* **Files**: `src/app/(app)/settings/page.tsx` → `src/components/settings-view.tsx`
* **What it is**: Personal configuration dashboard showing live integration health (Postgres, Neo4j, LLM, Embeddings, GitHub, Microsoft Entra ID, ADO), configured model profiles, personal monthly USD/INR & token quota usage, and full data export.
* **How we use it**: Verify which integrations are active, monitor personal LLM spend against your monthly budget (`quotaResetDay`-aware), and export all logs as Markdown or JSON.
* **APIs & Services**: `GET /api/health`, `GET /api/models`, `GET /api/quota`, `GET /api/export` → `config.service.ts`, `quota.service.ts`, `export.service.ts`.

### `/admin` — Enterprise LLM Cost Governance & User RBAC
* **Files**: `src/app/(app)/admin/page.tsx` → `src/components/admin-view.tsx`
* **What it is**: Three-tier RBAC administration console (`ADMIN` / `SUPER_ADMIN` only, enforced at both `src/middleware.ts` and `requireAdmin()`/`requireSuperAdmin()`).
* **How we use it**:
  * **Overview**: Monitor organization-wide monthly spend (USD/INR), projected run-rate, model breakdown, 30-day trend, and top spenders (filtered to active billing cycle + `SUCCESS` calls).
  * **Users & Quotas**: Search users, adjust `monthlyBudgetUsd` / `tokenQuotaMonthly`, block/unblock AI access, reset usage, or (as `SUPER_ADMIN` only) manage `ADMIN`/`SUPER_ADMIN` roles.
  * **Audit Logs**: Filter and export `LlmCallLog` records (`GET /api/admin/logs/export`).
  * **Global Settings**: Toggle the organization-wide emergency LLM killswitch (`global_llm_killswitch`, `SUPER_ADMIN` only).
* **APIs & Services**: `GET /api/admin/stats`, `GET /api/admin/users`, `PUT /api/admin/users/[id]`, `GET /api/admin/users/[id]/usage`, `GET /api/admin/logs`, `GET /api/admin/logs/export`, `GET/PUT /api/admin/settings` → `admin.service.ts`, `quota.service.ts`.
