<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# DevLogger Agent Guidelines & Architecture Rules

DevLogger is an **Enterprise Engineering Intelligence Platform & Collective Memory Hub** built with Next.js 16 (App Router), React 19, Prisma 7 with PostgreSQL (`pgvector`), Neo4j Graph Database, and the Model Context Protocol (MCP).

---

## 1. Project Architecture & Standards

### A. Data Layer
* **Primary Truth**: PostgreSQL managed via Prisma (`prisma/schema.prisma`, `prisma.config.ts`).
* **Singleton Client**: Always import `prisma` from `@/lib/prisma` (cached on `globalThis` across all environments). Do NOT instantiate `new PrismaClient()` directly in routes or services.
* **Vector Embeddings**: Stored in `LogEntry.embedding`, `Note.embedding`, and `WorkItem.embedding` (`Float[]`) and ranked via cosine similarity (`src/lib/similarity.ts`).
* **Knowledge Graph**: Neo4j is a derived mirror for entity relationships (`Developer`, `LogEntry`, `Repo`, `WorkItem`, `Note`, `Tag`) managed in `src/server/services/graph.service.ts`. All Cypher queries MUST scope by `userId` and clean up stale edges on update.

### B. Directory Structure
```text
src/
├── app/
│   ├── page.tsx                    # Root redirect / landing entry
│   ├── landing/page.tsx            # Public Enterprise Landing Page
│   ├── signin/page.tsx             # Auth.js Sign-In Page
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
│   │   ├── repos/page.tsx          # Tracked Repositories (/repos, /repos/[id])
│   │   ├── mcp/page.tsx            # MCP Tools & API Keys (/mcp)
│   │   ├── api-docs/page.tsx       # Interactive OpenAPI Explorer (/api-docs)
│   │   ├── admin/page.tsx          # LLM Cost & User Quotas (/admin)
│   │   └── settings/page.tsx       # System Settings & Integrations (/settings)
│   └── api/                        # REST API Endpoints (including /api/admin/* & /api/health)
├── components/                     # React 19 UI Components
├── lib/                            # Prisma, Neo4j, env, url, date, clipboard, AI client, ADO client
├── server/
│   ├── api-utils.ts                # withErrorHandling() uniform HTTP error mapper
│   ├── auth-helpers.ts             # requireUserId(), requireAdmin(), requireSuperAdmin(), errors
│   ├── ownership.ts                # assertRepoOwnedByUser(), assertWorkItemOwnedByUser()
│   └── services/                   # Domain & sync services (log, note, repo, appraisal, quota, admin, sync/)
└── mcp/                            # Model Context Protocol stdio server (src/mcp/index.ts)
tests/                              # Node native test runner suite (tsx --test)
```

---

## 2. Security, Auth, RBAC & Data Integrity Rules

* **Three-Tier RBAC**: `USER`, `ADMIN`, `SUPER_ADMIN`.
  * Admin routes use `requireAdmin()` / `requireSuperAdmin()`.
  * `ADMIN` users CANNOT modify `ADMIN` or `SUPER_ADMIN` accounts or promote users above `USER`.
  * Edge middleware (`src/middleware.ts`) verifies NextAuth JWT tokens via `getToken` and enforces `/admin` RBAC.
* **Dev Credentials Gating**: Passwordless `credentials` login in `src/auth.ts` is strictly disabled in `NODE_ENV=production` unless `ENABLE_DEV_AUTH=true`.
* **Dual Auth & MCP**: REST routes validate NextAuth cookies or `x-api-key` / `Authorization: Bearer dl_live_...` (`SHA-256` hashed). `src/mcp/index.ts` requires a valid `DEVLOGGER_API_KEY` and never falls back to an arbitrary user.
* **IDOR Prevention**: Always verify foreign key ownership (`assertRepoOwnedByUser`, `assertWorkItemOwnedByUser`) before linking, and verify `deleteMany` count > 0 before removing Neo4j nodes (`removeGraphNode(label, id, userId)`).
* **UTC Date Handling**: Format all `@db.Date` columns in UTC using `formatUtcDate()` from `@/lib/date`. Never use local-timezone `date-fns/format` on UTC midnight dates.
* **URL & XSS Safety**: Validate external URLs with `isSafeHttpUrl` / `safeHttpUrl` (`src/lib/url.ts`) to block `javascript:` / `data:` URIs, and escape dynamic strings in HTML tooltips.
* **Quota & Embeddings**: Always generate embeddings via `embedTextWithQuota()` (`src/server/services/quota.service.ts`) and never overwrite existing embeddings with `[]` on transient errors.

---

## 3. Essential Commands

* `npm run dev`: Launch local Next.js dev server on `http://localhost:3000`.
* `npm test`: Run unit & security regression tests (`tsx --test tests/*.test.ts`).
* `npm run typecheck`: Run TypeScript compiler (`tsc --noEmit`). Must return 0 errors.
* `npm run lint`: Run ESLint (`eslint`).
* `npm run build`: Production Next.js build (use `npx next build --webpack` on Windows if Turbopack hits `@prisma/client` junction-point issues).
* `npm run db:push`: Sync Prisma schema directly with PostgreSQL.
* `npm run db:check`: Verify PostgreSQL & Neo4j connectivity.
* `npm run db:studio`: Open Prisma Studio database viewer.
* `npm run mcp`: Run the MCP stdio server with `tsx src/mcp/index.ts`.

---

## 4. Testing & API Collection

* Unit & security tests live in `tests/*.test.ts` and run with `npm test`.
* Postman & Bruno collection is at `devlogger.postman_collection.json` (and `public/devlogger.postman_collection.json` for `/api-docs` download).

---

## 5. Mandatory Feature Documentation Rule

Whenever you implement, ship, or modify ANY feature or architecture component:
1. Record **what was built** (feature name, endpoints, schemas, components).
2. Record **why it was built this way** (engineering thought process, trade-offs, design rationale).
3. Update `docs/13-architecture-changelog-and-thought-process.md` and the appropriate file in `docs/phases/`.
