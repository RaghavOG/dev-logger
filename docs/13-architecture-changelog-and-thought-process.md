# Engineering Overview, Architecture & Thought Process

This document provides a comprehensive summary of all systems, features, and UI/UX architectures implemented in **DevLogger**, along with the engineering thought process, technical trade-offs, and rationale behind each decision.

---

## 1. Product Vision & Positioning

### Shift to Internal Enterprise Engineering Platform
* **Context**: Initially, DevLogger was framed as a generic personal/open-source developer logger.
* **Evolution**: Repositioned into an **Enterprise Engineering Intelligence Platform & Collective Memory Hub** built for corporate engineering squads.
* **Core Problem Solved**:
  1. **Tribal Knowledge Loss**: When engineers switch teams or leave the company, their mental model and context disappear. DevLogger automatically indexes daily work logs, commits, PRs, and tickets into a persistent **Neo4j Knowledge Graph** and **PostgreSQL (pgvector) RAG** index.
  2. **Standup & Review Overhead**: Engineers waste time manually reconstructing what they did for daily standups and quarterly performance appraisals. DevLogger automates both in 1 click.
  3. **AI Pair Programming Context**: Cursor, VS Code, and Claude Desktop can query institutional memory directly using the **Model Context Protocol (MCP)**.

---

## 2. Core Modules & Thought Process

```mermaid
graph TD
    A[Daily Work Logger] -->|Auto-Vectorize & Sync| B[(Postgres pgvector)]
    A -->|Entity Ingestion| C[(Neo4j Bolt Graph)]
    D[Azure DevOps & GitHub] -->|OAuth Sync| A
    B --> E[Ask AI Dual RAG Engine]
    C --> F[Interactive Knowledge Graph]
    A --> G[Morning Standup Generator]
    A --> H[1-Click Appraisal Exporter]
    B & C & A --> I[MCP Server for IDEs]
```

### A. Bespoke Enterprise Homepage (`/`)
* **Thought Process & Rationale**:
  - Generic SaaS landing pages with purple gradients, biscuit badges, and fake bento boxes feel uninspired and unsuited for an internal engineering platform.
  - Built a **clean, precision-engineered command deck** with high-contrast typography, deep slate/obsidian dark mode, and an interactive 5-module engine simulator (*Ask AI RAG*, *Daily Logging*, *Neo4j Graph*, *Appraisal Exporter*, *MCP Server*).
  - Emphasizes enterprise SSO (Microsoft Entra ID / GitHub Enterprise), VPC security, and zero external data exposure.
  - Streamlined routing: the homepage resides at `/`, while the internal logger is at `/today` with quick keyboard shortcuts (`⌘K` $\rightarrow$ `G T`).

---

### B. Daily Work Logger (`/today`)
* **Features Built**:
  - **Draft Auto-Persistence**: Automatically saves unsubmitted text into `localStorage` (`devlogger-log-draft`) on every keystroke and restores it on page reload, ensuring no lost work.
  - **Inline Entity Autocomplete (`@` and `#`)**: Live popover listening for `@` (synced repositories) and `#` (Azure DevOps work items, tags).
  - **1-Click Quick Date Switcher**: Fast pills (`[ Today ]`, `[ Yesterday ]`) enabling retrospective logging without opening date modals.
  - **Live Velocity Metrics**: Word and character counter in the composer toolbar.
  - **Keyboard Accelerators**: `⌘+Enter` to submit.

---

### C. 365-Day Activity & Velocity Heatmap (`/stats`)
* **Thought Process & Bug Fix**:
  - *Problem*: In 365-day mode, the 52-week grid container was expanding wider than the viewport, creating an annoying horizontal scrollbar on the entire page when the sidebar was open.
  - *Solution*:
    1. Isolated horizontal scrolling (`overflow-x-auto max-w-full scrollbar-thin`) strictly to the calendar container inside the card.
    2. Added `w-full max-w-full overflow-x-hidden` to parent view wrappers.
    3. Auto-scrolls to the rightmost edge (today's date) on mount so recent activity is immediately visible while allowing smooth scrolling backward through the year.
  - *UI Upgrades*: Added aligned month headers (`Jan`, `Feb`, `Mar`...), weekday row indicators (`Mon`, `Wed`, `Fri`), and streak badges (`🔥 Current` & `· Best`).

---

### D. Model Context Protocol (MCP Server & API Keys)
* **Thought Process & Architecture**:
  - *Problem*: Exposing direct database connection strings (`DATABASE_URL`, `NEO4J_URI`) to client IDEs is a major security risk for enterprise setups.
  - *Solution*:
    1. Built a dedicated HTTP API endpoint layer (`/api/mcp`) authenticated via **SHA-256 hashed API Keys** (`dl_live_...`).
    2. Built the MCP stdio server in `src/mcp/index.ts` containing **14 production tools**:
       - `devlogger_get_logs`, `devlogger_search`, `devlogger_ask_ai`, `devlogger_query_graph`
       - `devlogger_log_work`, `devlogger_update_log`, `devlogger_delete_log`
       - `devlogger_create_note`, `devlogger_list_notes`, `devlogger_get_standup`
       - `devlogger_list_work_items`, `devlogger_sync_ado`, `devlogger_list_repos`, `devlogger_get_stats`
    3. Added **API Key Management** (`/mcp`) for creating, copying, and revoking scoped keys with instant SHA-256 verification.

---

### E. 1-Click Appraisal & Performance Review Packet Exporter (`/appraisal`)
* **Thought Process**:
  - Writing self-appraisals and promotion documents is notoriously painful. Engineers forget what they shipped 6 months ago.
  - Aggregates an entire quarter (`Q1`, `Q2`, `Q3`, `Q4`) or Full Year of work items, merged features, bug fixes, and resolved blockers.
  - Generates:
    - Executive contribution summary and key metrics.
    - Verified list of delivered user stories and fixed bugs.
    - Resolved blockers and architectural contributions.
  - Supports **Copy Markdown**, **Download `.md`**, and **1-Click Print to PDF** (`@media print` CSS layout).

---

### F. Morning Standup Generator (`/standup`)
* **Features**:
  - Aggregates yesterday's completed logs, today's active logs, and open ADO tickets.
  - Multi-format switcher: **Visual Section Cards**, **Slack Format**, **Markdown**, and **Plain Text**.
  - Dedicated **"Copy Plain Text"** and **"Copy Markdown"** buttons with instant toast feedback.

---

### G. Knowledge Graph Floating HUD Island (`/graph`)
* **Features**:
  - Interactive force-directed graph connecting `Developer → Repo → WorkItem → LogEntry → Note → Tag`.
  - Floating HUD control island with live node search, camera centering, repository filtering, physics toggles (particle flow, label visibility), and canvas zoom presets.

---

### I. LLM Costing Engine, Per-User Quota Management & Admin Governance (`/admin`)
* **Thought Process & Architecture**:
  - *Problem*: Enterprise engineering teams adopting LLM tooling risk runaway API costs and lack visibility into which developer or model drives consumption.
  - *Solution*:
    1. **Three-Tier RBAC**: Introduced `UserRole` (`USER`, `ADMIN`, `SUPER_ADMIN`). Regular engineers have clean, uncluttered access; Admin features are completely hidden from non-admin navigation.
    2. **Real-time Cost Calculation (`src/lib/llm-pricing.ts`)**: Standardized pricing tables computing exact USD cost per invocation with 6-decimal precision.
    3. **Pre-Execution Quota Assertion (`src/server/services/quota.service.ts`)**: Fast pre-flight check preventing model invocations if a user's monthly budget or token limit is exhausted (`429 Quota Exceeded`).
    4. **In-Depth Admin Dashboard (`/admin`)**: 5 comprehensive tabbed views with URL `?tab=` deeplinking:
       - **Spend Analytics (₹ INR)**: Total org spend, run-rate forecasting (`dailyRunRateInr`), projected month spend, model cost distribution bars, 30-day spend history trend, and top spenders leaderboard.
       - **User Quotas**: User search and role filter, budget editing modal with 1-click Rupee tier presets (`₹500`, `₹1,500`, `₹3,500`), role promotion/demotion, instant quota resets, and access blocking.
       - **Live Audit Stream**: Filterable real-time table of recent LLM invocations with model badge, endpoint tag, token count, cost in INR/USD, latency, and status with 1-click CSV export.
       - **Pricing Matrix**: Standardized model pricing rates table in Rupees per 1M tokens.
       - **Global Policies & Killswitch**: Emergency organization-wide LLM killswitch and default user provisioning policies.
    5. **User Personal Quota Transparency (`/settings`)**: Dedicated card showing the engineer's monthly Rupee budget, token consumption, percentage utilized progress bars, and billing cycle reset date.

---

### J. AI Chat, Dual-RAG Query Engine & Conversational Context (`/ask`)
* **Thought Process & Architecture**:
  - **Dual-RAG**: Blends 1536-dim semantic embeddings (`text-embedding-3-small`) with PostgreSQL structured aggregations (`WorkItem`, per-repo activity summaries).
  - **Fallback Context**: Automatically supplies recent logs if semantic similarity is 0, ensuring general questions (*"what did I work on?"*) are always answered accurately.
  - **Rich Markdown Formatting**: Renders headings, code blocks, lists, and bold text via [`src/components/markdown-content.tsx`](../src/components/markdown-content.tsx).
  - **Collapsible Sources**: Collapsible `▶ Sources (N)` dropdown defaulted to closed for an uncluttered reading experience.
  - **Message Actions**: Copy button positioned in the message footer alongside the timestamp.

---

### K. Root RBAC & Authentication Middleware (`src/middleware.ts`)
* **Security Architecture**:
  - NextAuth v5 session resolution on edge requests.
  - Unauthenticated requests to app routes (`/today`, `/dashboard`, `/standup`, `/appraisal`, `/stats`, `/graph`, `/ask`, `/search`, `/work`, `/repos`, `/mcp`, `/settings`, `/admin`) are redirected to `/signin`.
  - `/admin` is strictly guarded by role (`ADMIN` | `SUPER_ADMIN`). Non-admin users attempting to open `/admin` are redirected to `/today`.

---

## 3. Dedicated Architecture Documentation (`arch-docs/`)

- [`arch-docs/01-ask-api-working.md`](../arch-docs/01-ask-api-working.md) — Ask API, dual retrieval, prompt synthesis, conversation turn memory.
- [`arch-docs/02-llm-costing-and-quotas.md`](../arch-docs/02-llm-costing-and-quotas.md) — Token pricing formula ($ and ₹), quota pre-flight gate, month-end forecasting.
- [`arch-docs/03-knowledge-graph.md`](../arch-docs/03-knowledge-graph.md) — Neo4j graph model, relational querying vs SQL, MCP graph tool integration.
- [`arch-docs/04-vector-embeddings-and-search.md`](../arch-docs/04-vector-embeddings-and-search.md) — 1536-dim vector embeddings, ingestion pipeline, cosine similarity math.

---

## 4. Route Map & Keyboard Navigation

| Route | Purpose | Keybinding |
| :--- | :--- | :--- |
| `/` | Enterprise Platform Homepage & Capability Simulator | — |
| `/today` | Daily Work Logger & Work Item Linker | `G T` |
| `/dashboard` | High-Level Velocity & Activity Recap | `G D` |
| `/standup` | Morning Standup Generator (Slack/Markdown) | `G U` |
| `/appraisal` | 1-Click Quarterly Appraisal / Promotion Exporter | `G P` |
| `/stats` | 365-Day Activity Heatmap & Velocity Analytics | `G V` |
| `/graph` | Neo4j Knowledge Graph & Floating HUD Controls | `G G` |
| `/ask` | AI Dual RAG Chat with Citation Sources | `G A` |
| `/search` | Global Semantic & Dense Vector Search | `G S` |
| `/work` | Azure DevOps & GitHub Work Item Board | `G W` |
| `/repos` | Synced Repositories & Workload Insights | `G R` |
| `/mcp` | Model Context Protocol Tools & API Key Manager (`?tab=`) | `G M` |
| `/admin` | LLM Cost Governance, User Quotas & Audit Stream (`?tab=`) *(Admins only)* | — |
| `/settings` | Integrations, Personal AI Quota & Preferences | `G ,` |
| `/api-docs` | Interactive OpenAPI 3.1.0 Swagger Explorer | — |
| `Global` | Open Command Palette | `⌘K` / `Ctrl+K` |
| `Global` | Toggle Sidebar Collapse | `⌘B` / `Ctrl+B` |

---

## 5. Key Architectural Fixes & Quality Safeguards

1. **Self-Healing Prisma Client (`src/lib/prisma.ts`)**:
   - Added prototype property checks (`"llmCallLog" in globalForPrisma.prisma`) to ensure hot-reloads never cache stale Prisma client instances lacking newly generated models.
2. **Root RBAC Auth Middleware (`src/middleware.ts`)**:
   - Central edge guard redirecting unauthenticated users and blocking non-admin access to `/admin`.
3. **Strict Isolated Calendar Scrolling (`src/components/activity-heatmap.tsx`)**:
   - Contained wide 52-week layout inside an isolated sub-container (`overflow-x-auto max-w-full`) preventing viewport horizontal overflow.
4. **Hydration Uniformity (`src/components/app-sidebar.tsx`)**:
   - Unified the Brand logo into a single consistent `<Link>` element across collapsed and expanded states, guaranteeing 100% server/client HTML parity.
5. **Intl Fraction Bounds Guard (`src/lib/llm-pricing.ts`)**:
   - Safe range clamping for `minimumFractionDigits <= maximumFractionDigits` to prevent `RangeError` exceptions on integer formats.
6. **TypeScript Safety**:
   - Complete project type-checking verified with `npx tsc --noEmit` ($\rightarrow$ 0 errors).

---

## 6. Advanced Azure DevOps Context & Bug Intelligence

* **Context & Inspiration**: Ported advanced entity extraction patterns and bug context models from `enterprise AI` into DevLogger's core PostgreSQL, Vector Embeddings, MCP Server, and UI layers.
* **What Was Built**:
  1. **Expanded Entity Schema (`prisma/schema.prisma`)**:
     - Added first-class fields to `WorkItem`: `reproSteps` (`Microsoft.VSTS.TCM.ReproSteps`), `acceptanceCriteria` (`Microsoft.VSTS.Common.AcceptanceCriteria`), `severity` (`Microsoft.VSTS.Common.Severity`), `assignedTo`, `createdBy`, `devOwner` (`Custom.DevOwner`), `qaOwner` (`Custom.QAOwner`), `boardColumn`, `parentId`, and `commentsJson`.
  2. **Multi-Source Context Vector Embeddings (`src/server/services/sync/common.ts`)**:
     - Work items now embed a rich synthesis of `Title`, `Description`, `Acceptance Criteria`, `Repro Steps`, `Severity`, `Assignee`, and `Discussion Comments` into 1536-dimensional vectors for semantic search in `/ask` and `/search`.
  3. **Discussion Thread Comments Fetching (`src/lib/ado/client.ts` & `azure-devops.ts`)**:
     - Ingests discussion comments timeline (`GET /_apis/wit/workitems/{id}/comments?api-version=7.1`) to capture developer deliberations and RCA decisions.
  4. **Pull Request Discovery (`src/lib/ado/client.ts` & `devlogger_get_pull_requests`)**:
     - Added PR retrieval engine (`GET /_apis/git/repositories/{repo}/pullrequests`) and exposed as an MCP tool to link code review contexts with daily logs.
  5. **Rich Work Items Board UI (`src/components/my-work-view.tsx`)**:
     - Upgraded ticket cards with severity pills (`1 - Critical`, `2 - High`), assignee badges, and collapsible accordions for Acceptance Criteria, Repro Steps, and Discussion Timelines.
  6. **Enhanced Test Suite (`scripts/test-mcp.ts`)**:
     - Expanded test coverage to 29 integration assertions across 10 functional categories.
* **Why Built This Way**:
  - Raw titles and descriptions lack actionable engineering nuance. Acceptance criteria and repro steps provide the exact constraints needed for AI agents (Cursor, Claude Desktop, Antigravity) to understand the task without switching back to Azure DevOps.

---

## 7. Standalone Decoupled Mode & Vercel Serverless Deployment

* **Context**: Documented how to run DevLogger completely standalone without Azure DevOps (ADO) and deploy it to Vercel serverless infrastructure with cloud PostgreSQL (`pgvector`) and Neo4j AuraDB.
* **What Was Built**:
  1. **Deployment & Decoupling Guide (`docs/14-vercel-deployment-and-standalone-guide.md`)**:
     - Detailed setup for running without ADO via built-in Developer/Super-Admin credentials or GitHub OAuth.
     - Step-by-step instructions for managed cloud PostgreSQL on Neon/Supabase with `pgvector`.
     - Configuration for Neo4j AuraDB (and graceful degradation when omitted).
     - Local IDE MCP client configuration pointing to remote Vercel deployments via standard API keys.
* **Why Built This Way**:
  - DevLogger's Zod environment parser and provider modules are decoupled by design. By documenting how feature flags and serverless connection pooling work together, teams can deploy to Vercel within minutes with zero code modifications.

---

## 8. Playwright E2E & Security Regression Test Suite

* **Context**: Added an end-to-end Playwright test suite covering authentication, API validation/error handling, XSS prevention, navigation targets, timezone accuracy, and UI race conditions.
* **What Was Built**:
  1. **Playwright Configuration (`playwright.config.ts`) & NPM Script (`package.json`)**:
     - Configured `@playwright/test` (`npm run test:e2e`) targeting `http://localhost:3000` with Chromium.
  2. **Auth Helpers (`tests/e2e/helpers/auth.ts`)**:
     - Added `signInAsDev`, `createTempApiKey`, and `deleteTempApiKey` helpers.
  3. **API & Security Regression Tests (`tests/e2e/api-security.spec.ts`)**:
     - Tests forged session cookie rejection, unauthenticated 401s, malformed JSON 400s, invalid pagination/enum/date query validation, 404s on missing resources, `javascript:` URL rejection, and `FULL` year appraisal date ranges.
  4. **UI & Functional Regression Tests (`tests/e2e/ui-bugs.spec.ts`)**:
     - Tests `/api-docs` Postman collection download link, `/dashboard` navigation links to `/today`, `javascript:` anchor prevention on `/repos/[id]`, Knowledge Graph tooltip XSS escaping, `/standup` unhandled promise rejection resilience, `SearchPanel` out-of-order response handling, and `ActivityHeatmap` negative-UTC-offset date formatting.
* **Why Built This Way**:
  - Using Playwright's browser context, route interception, and APIRequestContext allows testing both server-side REST contracts and client-side browser behavior (timezone, XSS execution, async race conditions) in a single suite.

---

## 9. Production Readiness, Security Hardening & Comprehensive Test Suite

* **Context**: Hardened DevLogger for production deployment across authentication, RBAC, multi-tenant isolation (IDOR), billing/quota accuracy, UTC date handling, Azure DevOps sync concurrency, MCP authentication, frontend XSS/async resilience, and automated testing.
* **What Was Built**:
  1. **Auth & Edge RBAC (`src/auth.ts`, `src/app/signin/page.tsx`, `src/middleware.ts`, `src/lib/env.ts`)**:
     - Gated the passwordless `SUPER_ADMIN` Credentials provider behind `NODE_ENV !== "production" || ENABLE_DEV_AUTH === "true"`.
     - Upgraded `src/middleware.ts` to verify NextAuth JWTs via `getToken` and enforce `/admin` role checks (`ADMIN` / `SUPER_ADMIN`) at the edge.
  2. **Multi-Tenant IDOR & RBAC Enforcement (`src/server/ownership.ts`, `src/server/services/*.ts`, `src/server/api-utils.ts`)**:
     - Verified `repoId` and `workItemId` ownership in `log`, `note`, `work-item`, and `conversation` services before linking.
     - Scoped `removeGraphNode` by `userId` and checked `deleteMany` counts before deleting Neo4j nodes; added stale-edge cleanup in `graph.service.ts`.
     - Hardened `updateUserQuotaAndRole` in `admin.service.ts` so `ADMIN` cannot modify `ADMIN`/`SUPER_ADMIN` accounts or promote users, returning `403 ForbiddenError` / `404 NotFoundError`.
     - Added uniform `SyntaxError` (400), `NotFoundError` (404), and Prisma `P2025`/`P2002` handling in `withErrorHandling`, plus Zod query validation across REST routes.
  3. **Billing Cycles, UTC Dates, Embeddings & Sync (`src/server/services/quota.service.ts`, `src/lib/date.ts`, `src/server/services/appraisal.service.ts`, `src/server/services/sync/*`, `src/mcp/index.ts`)**:
     - Implemented UTC-aware `getCycleRange(resetDay)` and filtered admin spend/usage aggregations by active billing cycle and `status: "SUCCESS"`.
     - Standardized UTC `@db.Date` formatting via `formatUtcDate` and fixed `FULL` year appraisal bounds in UTC.
     - Added `embedTextWithQuota` so embeddings enforce quotas, record LLM usage, and never overwrite existing vectors with `[]` on transient failures.
     - Fixed ADO WIQL sync race conditions with sequential execution and atomic `prisma.workItem.upsert`, fixed ADO PR project/repo URL encoding, and required valid `DEVLOGGER_API_KEY` in `src/mcp/index.ts`.
  4. **Frontend Security, Resilience & Production Headers (`next.config.ts`, `src/lib/url.ts`, `src/lib/clipboard.ts`, `src/components/*`)**:
     - Added `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` headers in `next.config.ts`.
     - Escaped Knowledge Graph tooltips (`graph-view.tsx`), restricted external links to `http:`/`https:` (`safeHttpUrl`), fixed Postman collection download (`public/devlogger.postman_collection.json`) and `/today` links, guarded clipboard & API promises, and fixed `MentionAutocomplete` / `SearchPanel` race conditions.
  5. **Automated Test Suite (`tests/*.test.ts`, `npm test`)**:
     - Added unit & integration tests using Node's native test runner + `tsx` covering security helpers, RBAC, quota cycles, UTC date/appraisal ranges, AI client caching, and API error handling.
* **Why Built This Way**:
  - Centralizing ownership checks (`ownership.ts`), URL sanitization (`url.ts`), UTC date formatting (`date.ts`), and quota-tracked embeddings (`embedTextWithQuota`) eliminates duplicated logic while ensuring consistent security and billing guarantees across REST APIs, background syncs, and MCP tools.

---

## 10. enterprise AI Feature Suite (Hybrid RRF, Incremental Sync, Compaction, Fallback Chain, Agentic RAG, Wiki/FLOW, Code Graph & Refine AI)

* **Context**: Integrated the 8 high-leverage GenAI engineering capabilities from `deployments/doc.md` into DevLogger's Next.js + PostgreSQL + Neo4j + MCP stack.
* **What Was Built**:
  1. **Hybrid Search with Reciprocal Rank Fusion (`src/lib/similarity.ts`, `src/server/services/search.service.ts`)**: Added `lexicalBm25Score` + `rankHybridRrf(k=60)` fusing dense cosine similarity with BM25 lexical matching.
  2. **Incremental Content-Hash Sync (`prisma/schema.prisma`, `src/server/services/sync/common.ts`)**: Added `WorkItem.contentHash`, `Repo.syncCursor`, and `SyncedFile` to skip unchanged entities/files and prune deleted paths.
  3. **Chat Memory Compaction (`src/server/services/conversation.service.ts`)**: Added `Conversation.summary` & `compactedCount`, auto-summarizing older turns once uncompacted messages exceed 10.
  4. **LLM Provider Fallback Chain & 60s Circuit Breaker (`src/lib/ai/models.ts`, `src/lib/ai/client.ts`)**: Ordered failover across OpenAI, AI Gateway, Groq, Gemini, and Ollama with per-provider 60s cooldowns.
  5. **Agentic RAG SSE Loop (`src/server/services/agentic-rag.service.ts`, `src/app/api/query/stream/route.ts`, `src/components/ask-view.tsx`)**: Planner → Hybrid Search → Evaluator → Composer streamed over SSE with numbered citations.
  6. **Repo Wiki & `FLOW.md` Generator (`src/server/services/wiki.service.ts`, `src/app/api/repos/[id]/wiki/route.ts`, `src/components/repo-detail.tsx`)**: Synthesizes Markdown wikis and Mermaid sequence/flow diagrams from repo activity.
  7. **Code & Symbol Knowledge Graph + Blast Radius (`src/server/services/code-graph.service.ts`, `src/app/api/graph/blast-radius/route.ts`)**: Indexes TS/JS/Python/Java `File` & `Symbol` nodes and `DEPENDS_ON` edges in Neo4j for 1-3 hop impact analysis.
  8. **Refine AI Workflow (`src/server/services/refine.service.ts`, `src/app/api/refine/route.ts`, `src/app/(app)/refine/page.tsx`, `src/components/refine-view.tsx`)**: Guided Idea → Questions → PRD + Blast Radius → Backlog → WorkItem creation flow.
* **Why Built This Way**:
  - Reuses DevLogger's existing PostgreSQL, Neo4j, and quota infrastructure without introducing heavy external services (Vespa/Temporal/Python microservices), keeping deployment single-app and Vercel/Docker friendly.




