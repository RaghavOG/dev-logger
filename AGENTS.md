<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# DevLogger Agent Guidelines & Architecture Rules

DevLogger is an **Enterprise Engineering Intelligence Platform & Collective Memory Hub** built with Next.js 16 (App Router), React 19, Prisma with PostgreSQL (`pgvector`), Neo4j Graph Database, and the Model Context Protocol (MCP).

---

## 1. Project Architecture & Standards

### A. Data Layer
* **Primary Truth**: PostgreSQL managed via Prisma (`prisma/schema.prisma`).
* **Dynamic Client**: Always import `prisma` from `@/lib/prisma`. Do NOT instantiate `new PrismaClient()` directly in routes.
* **Vector Embeddings**: Stored in the `Embedding` table (1536-dim vectors) queried via raw cosine similarity SQL (`<=>`).
* **Knowledge Graph**: Neo4j is a derived mirror for entity relationships (`User`, `LogEntry`, `Repo`, `WorkItem`, `Note`, `Tag`).

### B. Directory Structure
```
src/
├── app/
│   ├── page.tsx                    # Enterprise Home Landing Page (/)
│   ├── layout.tsx                  # Root layout with Theme Script & Font
│   ├── (app)/
│   │   ├── today/page.tsx          # Daily Work Logger (/today)
│   │   ├── dashboard/page.tsx      # Velocity Dashboard (/dashboard)
│   │   ├── standup/page.tsx        # Morning Standup Generator (/standup)
│   │   ├── appraisal/page.tsx      # Quarterly Appraisal Exporter (/appraisal)
│   │   ├── stats/page.tsx          # Activity Heatmap & Velocity (/stats)
│   │   ├── graph/page.tsx          # Neo4j Graph Visualizer (/graph)
│   │   ├── ask/page.tsx            # AI Dual RAG Chat (/ask)
│   │   ├── search/page.tsx         # Semantic & Keyword Search (/search)
│   │   ├── work/page.tsx           # Azure DevOps & GitHub Work Items (/work)
│   │   ├── repos/page.tsx          # Tracked Repositories (/repos)
│   │   ├── mcp/page.tsx            # MCP Tools & API Keys (/mcp)
│   │   ├── admin/page.tsx          # LLM Cost & User Quotas (/admin)
│   │   └── settings/page.tsx       # System Settings & Integrations (/settings)
│   └── api/                        # 25 REST Endpoints (including /api/admin/*)
├── components/                     # React 19 UI Components
├── lib/                            # Prisma, Neo4j, LLM pricing, API client utilities
├── server/                         # Server-side business logic & services
│   ├── services/                   # log, note, repo, appraisal, quota, admin, etc.
│   └── auth-helpers.ts             # requireUserId(), requireAdmin(), session resolution
└── mcp/                            # Model Context Protocol stdio server
```

---

## 2. Authentication, Authorization & RBAC
* **Three-Tier RBAC**: `USER` (normal developer), `ADMIN` (team lead / manager), `SUPER_ADMIN` (platform owner).
* **Role Guards**: Admin endpoints and `/admin` navigation are protected via `requireAdmin()` and `requireSuperAdmin()`. Normal users have zero visibility into administrative controls.
* **Dual Auth Support**: Every API route validates both NextAuth session cookies (browser) and `x-api-key` / `Authorization: Bearer` headers (MCP IDE clients) using `requireUserId()`.
* **API Key Format**: `dl_live_<32_random_bytes>`. The database stores the `SHA-256` hash only.

---

## 3. Essential Commands

* `npm run dev`: Launch local Next.js dev server on `http://localhost:3000`.
* `npm run typecheck`: Run TypeScript compiler (`tsc --noEmit`). Must return 0 errors.
* `npm run db:push`: Sync Prisma schema directly with PostgreSQL.
* `npm run db:studio`: Open Prisma Studio database viewer.
* `npm run mcp`: Run the MCP stdio server with `tsx src/mcp/index.ts`.

---

## 4. Testing & Postman Collection
* The complete Postman & Bruno collection is available at `devlogger.postman_collection.json`.
* Includes parameterized `{{baseUrl}}` and `{{apiKey}}` covering all 21 REST endpoints.

---

## 5. Mandatory Feature Documentation Rule
* **Rule**: Whenever you implement, ship, or modify ANY feature or architecture component:
  1. Record **what was built** (feature name, endpoints, schemas, components).
  2. Record **why it was built this way** (the engineering thought process, trade-offs, and design rationale).
  3. Update `docs/13-architecture-changelog-and-thought-process.md` and the appropriate file in `docs/phases/`.
