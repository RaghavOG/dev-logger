# DevLogger — Claude Guidelines

DevLogger is an **Enterprise Engineering Intelligence Platform & Collective Memory Hub** built with Next.js 16, React 19, Prisma (PostgreSQL + pgvector), Neo4j, and Model Context Protocol (MCP).

## Key Information
* **Agent Rules**: See [AGENTS.md](./AGENTS.md) for architecture rules, Next.js conventions, and folder structure.
* **API Documentation**: See [API_SPECIFICATION_DETAILED.md](./docs/API_SPECIFICATION_DETAILED.md) and [API_REFERENCE_SUMMARY.md](./docs/API_REFERENCE_SUMMARY.md).
* **Postman Collection**: Import [devlogger.postman_collection.json](./devlogger.postman_collection.json) directly into Postman or Bruno.

## Primary Commands
* `npm run dev`: Start Next.js dev server on `http://localhost:3000`
* `npm run typecheck`: Run `tsc --noEmit` (ensure 0 errors before committing)
* `npm run db:push`: Push Prisma schema to Postgres
* `npm run db:studio`: Launch Prisma Studio UI
* `npm run mcp`: Run local MCP stdio server (`tsx src/mcp/index.ts`)
* `npm run build`: Production Next.js build

## Mandatory Documentation Rule
Whenever building or modifying ANY feature, ALWAYS record **what was built** and **why it was built this way (thought process & rationale)** in `docs/` and `docs/phases/`.
