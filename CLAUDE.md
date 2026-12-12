# DevLogger — Claude Code Guidelines

DevLogger is an **Enterprise Engineering Intelligence Platform & Collective Memory Hub** built with Next.js 16 (App Router), React 19, Prisma 7 (PostgreSQL + `pgvector`), Neo4j, and Model Context Protocol (MCP).

## Authoritative Architecture & Rules
* Read [AGENTS.md](./AGENTS.md) before making any changes. It contains the full directory structure, Next.js 16 notices, RBAC/IDOR/UTC/XSS invariants, and documentation rules.
* API reference: [docs/API_SPECIFICATION_DETAILED.md](./docs/API_SPECIFICATION_DETAILED.md) and [docs/API_REFERENCE_SUMMARY.md](./docs/API_REFERENCE_SUMMARY.md).
* Postman collection: [devlogger.postman_collection.json](./devlogger.postman_collection.json).

## Primary Commands
* `npm run dev` — Start Next.js dev server on `http://localhost:3000`
* `npm test` — Run unit & security regression tests (`tsx --test tests/*.test.ts`)
* `npm run typecheck` — Run `tsc --noEmit` (must return 0 errors)
* `npm run lint` — Run ESLint
* `npm run build` — Production build (`npx next build --webpack` on Windows if Turbopack hits `@prisma/client` symlink errors)
* `npm run db:push` / `npm run db:check` / `npm run db:studio` — Prisma schema sync, DB health check, and studio UI
* `npm run mcp` — Start local MCP stdio server (`tsx src/mcp/index.ts`)

## Non-Negotiable Engineering Invariants
1. **Singleton Prisma**: Import `prisma` from `@/lib/prisma` only.
2. **Multi-Tenant Isolation (IDOR)**: Always call `assertRepoOwnedByUser` / `assertWorkItemOwnedByUser` (`@/server/ownership`) before linking foreign keys, and scope Neo4j `removeGraphNode` by `userId`.
3. **Auth & RBAC**: Never enable passwordless `credentials` auth in production without `ENABLE_DEV_AUTH=true`. Enforce `requireAdmin()` / `requireSuperAdmin()` in admin routes and `ADMIN` cannot modify `ADMIN`/`SUPER_ADMIN` targets.
4. **UTC Dates**: Format all `@db.Date` fields with `formatUtcDate()` (`@/lib/date`).
5. **Safe URLs & Clipboard**: Validate external URLs with `safeHttpUrl()` (`@/lib/url`) and copy via `copyToClipboard()` (`@/lib/clipboard`).
6. **Quota-Tracked Embeddings**: Use `embedTextWithQuota()` (`@/server/services/quota.service`) and never overwrite existing embeddings with `[]` on failure.
7. **Mandatory Documentation**: Record what was built and why in `docs/13-architecture-changelog-and-thought-process.md` and `docs/phases/`.
