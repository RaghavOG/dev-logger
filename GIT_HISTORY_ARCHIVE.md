# DevLogger: Pre-Rewrite Git History Archive

> **Archival Notice:**
> This document captures the complete git commit history and file change ledger of DevLogger prior to rewriting git history to purge historical secrets from early environment templates.

Generated on: 2026-08-31T11:09:48.819Z

## Commit Summary Table

| # | Hash (Short) | Date | Author | Commit Message |
|---|---|---|---|---|
| 17 | `544e32c` | 2026-08-31 | RaghavOG | feat: enhance work item context ingestion, test suite, and add standalone Vercel deployment guide |
| 16 | `a79da4b` | 2026-08-16 | RaghavOG | Refactor CommandPalette component to simplify keyboard shortcuts. Removed unused shortcut keys and streamlined key handling for opening the palette. Updated comments for clarity. |
| 15 | `4ffa4ec` | 2026-08-16 | RaghavOG | Add documentation for 1536-dimensional vector embeddings and search architecture. Include details on embedding generation, ingestion flow, search pipeline, cosine similarity calculations, and fallback mechanisms. Update architecture changelog to reference the new document. |
| 14 | `661065c` | 2026-08-16 | RaghavOG | Update MCP setup guide and configuration files to use placeholder paths and environment variables for DevLogger. This change standardizes the working directory and API key setup across documentation and code components. |
| 13 | `f0176c3` | 2026-08-16 | RaghavOG | Update architecture documentation and enhance middleware for improved authentication and role-based access control. Refactor token pricing references in documentation, add metadata for various pages, and implement detailed descriptions for user-facing components. Improve admin dashboard features and ensure consistent session handling across protected routes. |
| 12 | `e95d1fd` | 2026-08-16 | RaghavOG | Remove seed script for LLM usage records and enhance Admin and MCP pages with Suspense for improved loading states. Update AdminView to manage active tabs via URL parameters and improve AskView with clipboard copy notifications. Refactor MCP tools descriptions and implement tab management in MCPView. Enhance LLM pricing functions for better error handling and formatting. Update query service to improve context handling and scoring for logs and notes. |
| 11 | `a55ac05` | 2026-08-15 | RaghavOG | rs/sanity |
| 10 | `8e36130` | 2026-08-14 | raghav.singla | rs/fixed pricing |
| 9 | `d48cf23` | 2026-08-14 | raghav.singla | Implement LLM Cost Governance and User Quota Management features. Introduced three-tier RBAC for user roles, added admin endpoints for monitoring LLM usage, and created an admin dashboard for cost analytics and user management. Enhanced API documentation and updated Postman collection to reflect new endpoints. Updated user model to include quota fields and integrated quota checks in the authentication flow. |
| 8 | `8694a60` | 2026-08-14 | raghav.singla | Document DevLogger architecture, guidelines, and API specifications. Added comprehensive sections on project structure, authentication, essential commands, and mandatory documentation rules. Introduced detailed API reference and specifications, including endpoints for work logs, notes, and appraisal features. Included Postman collection for API testing and OpenAPI schema for documentation. Enhanced README and architecture changelog for better developer onboarding. |
| 7 | `fcbfae5` | 2026-08-14 | raghav.singla | Enhance user experience with toast notifications for clipboard actions in AppraisalView, McpView, and StandupView components. Implement auto-save and draft restoration in DailyLog component. Improve search functionality with quick suggestions and result filtering in SearchPanel. Update styling for better usability across components. |
| 6 | `b2c7ef3` | 2026-08-14 | raghav.singla | Implement new Appraisal feature with dedicated pages and API endpoints. Added AppraisalView component for displaying performance packets, integrated with the backend service for generating appraisal data. Updated layout to suppress hydration warnings and added navigation links for easy access to the new feature. |
| 5 | `5db02b5` | 2026-08-14 | raghav.singla | added features |
| 4 | `ae4217f` | 2026-08-14 | raghav.singla | added features |
| 3 | `e90d1b3` | 2026-08-14 | raghav.singla | Enhance development setup with a new management script and updated environment configuration. Added dev.sh for managing services, including starting, stopping, and logging for PostgreSQL and Neo4j. Updated .env.example to clarify database configurations and added Neo4j settings. |
| 2 | `500d807` | 2026-08-14 | raghav.singla | application |
| 1 | `4be822e` | 2026-07-29 | raghav.singla | Initial commit from Create Next App |

---

## Detailed Commit Logs & File Change Ledgers

### 17. Commit `544e32c` (`544e32c4dfa17c4cbc0df5c6c52dce848c157401`)

- **Author:** RaghavOG (`04raghavsingla28@gmail.com`)
- **Date:** 2026-08-31 16:37:36 +0530
- **Subject:** feat: enhance work item context ingestion, test suite, and add standalone Vercel deployment guide

**Files Modified & Statistics:**
```
arch-docs/05-pitch-deck-and-adoption-playbook.md   | 109 +++++++++++
 ...3-architecture-changelog-and-thought-process.md |  36 ++++
 docs/14-vercel-deployment-and-standalone-guide.md  | 134 +++++++++++++
 docs/README.md                                     |   1 +
 package.json                                       |   3 +-
 prisma/schema.prisma                               |  28 ++-
 scripts/test-mcp.ts                                | 215 +++++++++++++++++++++
 src/components/api-keys-manager.tsx                |  14 +-
 src/components/mcp-view.tsx                        | 181 ++++++++---------
 src/components/my-work-view.tsx                    | 111 +++++++++--
 src/lib/ado/client.ts                              |  83 ++++++++
 src/mcp/index.ts                                   | 137 ++++++++++++-
 src/server/services/ado.service.ts                 |  31 ++-
 src/server/services/sync/azure-devops.ts           |  30 ++-
 src/server/services/sync/common.ts                 |  42 +++-
 src/types/api.ts                                   |  23 +++
 16 files changed, 1040 insertions(+), 138 deletions(-)
```

---

### 16. Commit `a79da4b` (`a79da4b5cabe55701545bdaaa5db86a804453191`)

- **Author:** RaghavOG (`04raghavsingla28@gmail.com`)
- **Date:** 2026-08-16 03:04:33 +0530
- **Subject:** Refactor CommandPalette component to simplify keyboard shortcuts. Removed unused shortcut keys and streamlined key handling for opening the palette. Updated comments for clarity.

**Files Modified & Statistics:**
```
src/components/command-palette.tsx | 18 +-----------------
 1 file changed, 1 insertion(+), 17 deletions(-)
```

---

### 15. Commit `4ffa4ec` (`4ffa4ecba8933870b2a91059d432fc63698ab8ca`)

- **Author:** RaghavOG (`04raghavsingla28@gmail.com`)
- **Date:** 2026-08-16 02:36:26 +0530
- **Subject:** Add documentation for 1536-dimensional vector embeddings and search architecture. Include details on embedding generation, ingestion flow, search pipeline, cosine similarity calculations, and fallback mechanisms. Update architecture changelog to reference the new document.

**Files Modified & Statistics:**
```
arch-docs/04-vector-embeddings-and-search.md       |  93 +++++++
 ...3-architecture-changelog-and-thought-process.md |   1 +
 src/app/(app)/repos/page.tsx                       |   7 +-
 src/app/(app)/search/page.tsx                      |  18 +-
 src/components/admin-view.tsx                      |   6 +-
 src/components/appraisal-view.tsx                  |  74 +++---
 src/components/repos-view.tsx                      | 275 ++++++++++++++++-----
 src/components/search-panel.tsx                    | 267 ++++++++++++++------
 src/components/standup-view.tsx                    |   5 +-
 src/components/stats-view.tsx                      |  29 ++-
 10 files changed, 589 insertions(+), 186 deletions(-)
```

---

### 14. Commit `661065c` (`661065c2481fc6703787047660b4e85457ed07dd`)

- **Author:** RaghavOG (`04raghavsingla28@gmail.com`)
- **Date:** 2026-08-16 02:18:25 +0530
- **Subject:** Update MCP setup guide and configuration files to use placeholder paths and environment variables for DevLogger. This change standardizes the working directory and API key setup across documentation and code components.

**Files Modified & Statistics:**
```
.cursor/mcp.json            |  2 +-
 MCP_SETUP_GUIDE.md          | 10 ++++++++--
 src/components/mcp-view.tsx |  4 ++--
 3 files changed, 11 insertions(+), 5 deletions(-)
```

---

### 13. Commit `f0176c3` (`f0176c3cdfb097949a2bc386853f58ee8c15805c`)

- **Author:** RaghavOG (`04raghavsingla28@gmail.com`)
- **Date:** 2026-08-16 02:15:36 +0530
- **Subject:** Update architecture documentation and enhance middleware for improved authentication and role-based access control. Refactor token pricing references in documentation, add metadata for various pages, and implement detailed descriptions for user-facing components. Improve admin dashboard features and ensure consistent session handling across protected routes.

**Files Modified & Statistics:**
```
arch-docs/02-llm-costing-and-quotas.md             |  2 +-
 ...3-architecture-changelog-and-thought-process.md | 59 +++++++++++++++++-----
 src/app/(app)/appraisal/page.tsx                   |  5 ++
 src/app/(app)/ask/page.tsx                         |  5 ++
 src/app/(app)/dashboard/page.tsx                   |  5 ++
 src/app/(app)/graph/page.tsx                       |  5 ++
 src/app/(app)/mcp/page.tsx                         |  5 ++
 src/app/(app)/repos/page.tsx                       |  5 ++
 src/app/(app)/search/page.tsx                      |  5 ++
 src/app/(app)/settings/page.tsx                    |  5 ++
 src/app/(app)/standup/page.tsx                     |  5 ++
 src/app/(app)/stats/page.tsx                       |  5 ++
 src/app/(app)/today/page.tsx                       |  5 ++
 src/app/(app)/work/page.tsx                        |  5 ++
 src/app/layout.tsx                                 |  5 +-
 src/app/signin/page.tsx                            |  5 ++
 src/middleware.ts                                  | 42 +++++++--------
 17 files changed, 133 insertions(+), 40 deletions(-)
```

---

### 12. Commit `e95d1fd` (`e95d1fdfc2c5bbef92f0712e6d21018d676e6aa0`)

- **Author:** RaghavOG (`04raghavsingla28@gmail.com`)
- **Date:** 2026-08-16 02:04:45 +0530
- **Subject:** Remove seed script for LLM usage records and enhance Admin and MCP pages with Suspense for improved loading states. Update AdminView to manage active tabs via URL parameters and improve AskView with clipboard copy notifications. Refactor MCP tools descriptions and implement tab management in MCPView. Enhance LLM pricing functions for better error handling and formatting. Update query service to improve context handling and scoring for logs and notes.

**Files Modified & Statistics:**
```
arch-docs/01-ask-api-working.md        |  66 ++++++++++++++
 arch-docs/02-llm-costing-and-quotas.md |  81 +++++++++++++++++
 arch-docs/03-knowledge-graph.md        |  53 +++++++++++
 scripts/seed-llm-usage.ts              |  72 ---------------
 src/app/(app)/admin/page.tsx           |   7 +-
 src/app/(app)/mcp/page.tsx             |   5 +-
 src/components/admin-view.tsx          |  24 ++++-
 src/components/ask-view.tsx            | 159 +++++++++++++++++++++++++--------
 src/components/markdown-content.tsx    | 155 ++++++++++++++++++++++++++++++++
 src/components/mcp-view.tsx            |  52 +++++++----
 src/lib/ai/client.ts                   |  17 ++--
 src/lib/ai/models.ts                   |  58 +++++++-----
 src/lib/llm-pricing.ts                 |  31 ++++---
 src/middleware.ts                      |  60 +++++++++++++
 src/server/services/query.service.ts   | 122 +++++++++++++------------
 15 files changed, 741 insertions(+), 221 deletions(-)
```

---

### 11. Commit `a55ac05` (`a55ac05dd5f421545016690a3cdb91fea352d0eb`)

- **Author:** RaghavOG (`04raghavsingla28@gmail.com`)
- **Date:** 2026-08-15 15:14:53 +0530
- **Subject:** rs/sanity

**Files Modified & Statistics:**
```
.env.example | 30 +++++++++++++-----------------
 1 file changed, 13 insertions(+), 17 deletions(-)
```

---

### 10. Commit `8e36130` (`8e36130a8e6d8287d7613630200be688cff36af0`)

- **Author:** raghav.singla (`raghav.singla@bfhl.in`)
- **Date:** 2026-08-14 11:20:28 +0530
- **Subject:** rs/fixed pricing

**Files Modified & Statistics:**
```
src/components/admin-view.tsx        | 498 +++++++++++++++++++----------------
 src/components/settings-view.tsx     |  13 +-
 src/lib/llm-pricing.ts               |  73 ++++-
 src/server/services/admin.service.ts |  76 ++++--
 src/server/services/quota.service.ts |  11 +-
 5 files changed, 406 insertions(+), 265 deletions(-)
```

---

### 9. Commit `d48cf23` (`d48cf23911a9b32ee91775f79a652d403ae59867`)

- **Author:** raghav.singla (`raghav.singla@bfhl.in`)
- **Date:** 2026-08-14 11:00:03 +0530
- **Subject:** Implement LLM Cost Governance and User Quota Management features. Introduced three-tier RBAC for user roles, added admin endpoints for monitoring LLM usage, and created an admin dashboard for cost analytics and user management. Enhanced API documentation and updated Postman collection to reflect new endpoints. Updated user model to include quota fields and integrated quota checks in the authentication flow.

**Files Modified & Statistics:**
```
AGENTS.md                                          |   13 +-
 devlogger.postman_collection.json                  |  317 ++++--
 ...3-architecture-changelog-and-thought-process.md |   22 +-
 docs/phases/README.md                              |    1 +
 ...se-10-llm-costing-quotas-and-admin-dashboard.md |   73 ++
 openapi.json                                       |  211 ++++
 prisma/schema.prisma                               |   76 +-
 public/favicon.svg                                 |  105 ++
 scripts/seed-llm-usage.ts                          |   72 ++
 src/app/(app)/admin/page.tsx                       |   10 +
 src/app/api/admin/logs/export/route.ts             |   15 +
 src/app/api/admin/logs/route.ts                    |   26 +
 src/app/api/admin/settings/route.ts                |   26 +
 src/app/api/admin/stats/route.ts                   |   10 +
 src/app/api/admin/users/[id]/route.ts              |   30 +
 src/app/api/admin/users/[id]/usage/route.ts        |   13 +
 src/app/api/admin/users/route.ts                   |   16 +
 src/app/api/quota/route.ts                         |   10 +
 src/app/apple-icon.tsx                             |   48 +
 src/app/icon.svg                                   |  105 ++
 src/app/layout.tsx                                 |   11 +-
 src/app/signin/page.tsx                            |  132 ++-
 src/auth.ts                                        |   85 +-
 src/components/admin-view.tsx                      | 1096 ++++++++++++++++++++
 src/components/app-sidebar.tsx                     |   38 +-
 src/components/nav-links.tsx                       |   74 +-
 src/components/settings-view.tsx                   |   91 ++
 src/lib/ai/client.ts                               |   46 +-
 src/lib/llm-pricing.ts                             |  131 +++
 src/lib/openapi.ts                                 |  162 +++
 src/lib/prisma.ts                                  |    9 +-
 src/server/api-utils.ts                            |   21 +-
 src/server/auth-helpers.ts                         |  106 +-
 src/server/services/admin.service.ts               |  498 +++++++++
 src/server/services/log.service.ts                 |   39 +-
 src/server/services/query.service.ts               |  145 +--
 src/server/services/quota.service.ts               |  204 ++++
 src/types/next-auth.d.ts                           |   15 +-
 38 files changed, 3835 insertions(+), 267 deletions(-)
```

---

### 8. Commit `8694a60` (`8694a60d485f8a6a122c5aba6c029a69bf9398f6`)

- **Author:** raghav.singla (`raghav.singla@bfhl.in`)
- **Date:** 2026-08-14 02:54:27 +0530
- **Subject:** Document DevLogger architecture, guidelines, and API specifications. Added comprehensive sections on project structure, authentication, essential commands, and mandatory documentation rules. Introduced detailed API reference and specifications, including endpoints for work logs, notes, and appraisal features. Included Postman collection for API testing and OpenAPI schema for documentation. Enhanced README and architecture changelog for better developer onboarding.

**Files Modified & Statistics:**
```
AGENTS.md                                          |  72 ++
 CLAUDE.md                                          |  20 +-
 devlogger.postman_collection.json                  | 428 +++++++++++
 ...3-architecture-changelog-and-thought-process.md | 143 ++++
 docs/API_REFERENCE_SUMMARY.md                      |  82 +++
 docs/API_SPECIFICATION_DETAILED.md                 | 286 ++++++++
 docs/README.md                                     |  10 +
 docs/phases/README.md                              |  21 +-
 ...hase-09-mcp-appraisal-openapi-and-enterprise.md |  63 ++
 openapi.json                                       | 781 +++++++++++++++++++++
 package.json                                       |   8 +
 scripts/check-db.ts                                |  49 ++
 scripts/generate-openapi.ts                        |  22 +
 src/app/(app)/api-docs/page.tsx                    | 210 ++++++
 src/app/api/openapi/route.ts                       |  13 +
 src/lib/openapi.ts                                 | 397 +++++++++++
 16 files changed, 2595 insertions(+), 10 deletions(-)
```

---

### 7. Commit `fcbfae5` (`fcbfae5277a69117683dd13cc00257a9f86d2806`)

- **Author:** raghav.singla (`raghav.singla@bfhl.in`)
- **Date:** 2026-08-14 02:43:15 +0530
- **Subject:** Enhance user experience with toast notifications for clipboard actions in AppraisalView, McpView, and StandupView components. Implement auto-save and draft restoration in DailyLog component. Improve search functionality with quick suggestions and result filtering in SearchPanel. Update styling for better usability across components.

**Files Modified & Statistics:**
```
src/components/appraisal-view.tsx |   3 +
 src/components/daily-log.tsx      |  61 +++++++++--
 src/components/mcp-view.tsx       |   3 +
 src/components/search-panel.tsx   | 116 ++++++++++++++++----
 src/components/standup-view.tsx   | 221 ++++++++++++++++++++++++++++++++------
 src/components/toast-provider.tsx |  88 ++++++++++++---
 6 files changed, 416 insertions(+), 76 deletions(-)
```

---

### 6. Commit `b2c7ef3` (`b2c7ef3c7f702d38308bea9fb7dd9573284272ac`)

- **Author:** raghav.singla (`raghav.singla@bfhl.in`)
- **Date:** 2026-08-14 02:34:15 +0530
- **Subject:** Implement new Appraisal feature with dedicated pages and API endpoints. Added AppraisalView component for displaying performance packets, integrated with the backend service for generating appraisal data. Updated layout to suppress hydration warnings and added navigation links for easy access to the new feature.

**Files Modified & Statistics:**
```
src/app/(app)/appraisal/page.tsx         |   9 +
 src/app/(app)/{ => today}/page.tsx       |   0
 src/app/api/appraisal/route.ts           |  25 ++
 src/app/layout.tsx                       |   5 +-
 src/app/page.tsx                         | 504 +++++++++++++++++++++++++++++++
 src/components/activity-heatmap.tsx      | 103 +++++--
 src/components/app-sidebar.tsx           |  30 +-
 src/components/appraisal-view.tsx        | 252 ++++++++++++++++
 src/components/command-palette.tsx       |  17 +-
 src/components/graph-view.tsx            | 313 ++++++++++++++++---
 src/components/mcp-view.tsx              |  83 +++--
 src/components/nav-links.tsx             |  10 +-
 src/lib/prisma.ts                        |  16 +-
 src/server/services/appraisal.service.ts | 260 ++++++++++++++++
 14 files changed, 1491 insertions(+), 136 deletions(-)
```

---

### 5. Commit `5db02b5` (`5db02b5032de4f6758fa391ea04d783519972a55`)

- **Author:** raghav.singla (`raghav.singla@bfhl.in`)
- **Date:** 2026-08-14 02:13:58 +0530
- **Subject:** added features

**Files Modified & Statistics:**
```
.cursor/mcp.json                        |    9 +
 MCP_SETUP_GUIDE.md                      |   85 ++
 package-lock.json                       | 1304 ++++++++++++++++++++++++++++++-
 package.json                            |    5 +-
 prisma/schema.prisma                    |   15 +
 src/app/(app)/mcp/page.tsx              |    9 +
 src/app/(app)/stats/page.tsx            |    9 +
 src/app/api/autocomplete/route.ts       |  115 +++
 src/app/api/keys/[id]/route.ts          |   19 +
 src/app/api/keys/route.ts               |   23 +
 src/app/layout.tsx                      |   23 +
 src/components/activity-heatmap.tsx     |  178 +++++
 src/components/api-keys-manager.tsx     |  199 +++++
 src/components/app-sidebar.tsx          |    2 +-
 src/components/command-palette.tsx      |   33 +
 src/components/daily-log.tsx            |   40 +-
 src/components/dashboard-view.tsx       |   69 +-
 src/components/mcp-view.tsx             |  378 +++++++++
 src/components/mention-autocomplete.tsx |  299 +++++++
 src/components/nav-links.tsx            |   23 +-
 src/components/settings-view.tsx        |    3 +
 src/components/stats-view.tsx           |  164 ++++
 src/components/theme-provider.tsx       |    8 +-
 src/mcp/index.ts                        |  701 +++++++++++++++++
 src/server/services/api-key.service.ts  |   83 ++
 src/server/services/log.service.ts      |   74 +-
 src/server/services/stats.service.ts    |    4 +-
 27 files changed, 3783 insertions(+), 91 deletions(-)
```

---

### 4. Commit `ae4217f` (`ae4217f7ba99e068e178bb1aed7cd0f2ef3ed056`)

- **Author:** raghav.singla (`raghav.singla@bfhl.in`)
- **Date:** 2026-08-14 01:43:10 +0530
- **Subject:** added features

**Files Modified & Statistics:**
```
.gitignore                         |   3 +
 docs/FEATURES_AND_PITCH_DECK.md    | 249 +++++++++++++++++++
 src/app/(app)/layout.tsx           |  45 +---
 src/app/error.tsx                  |  98 ++++++++
 src/app/globals.css                | 289 ++++++++++++----------
 src/app/landing/page.tsx           | 488 +++++++++++++++++++++++++++++++++++++
 src/app/layout.tsx                 |  15 +-
 src/app/not-found.tsx              |  89 +++++++
 src/app/signin/page.tsx            |   9 +
 src/components/app-providers.tsx   |  13 +-
 src/components/app-sidebar.tsx     | 224 +++++++++++++++++
 src/components/command-palette.tsx | 403 ++++++++++++++++++++++++++++++
 src/components/nav-engagement.tsx  |  32 ++-
 src/components/nav-links.tsx       |  43 ++--
 src/components/theme-provider.tsx  | 121 +++++++++
 15 files changed, 1925 insertions(+), 196 deletions(-)
```

---

### 3. Commit `e90d1b3` (`e90d1b3e22228817cc1ff018caf04b425c2c4c9b`)

- **Author:** raghav.singla (`raghav.singla@bfhl.in`)
- **Date:** 2026-08-14 01:17:11 +0530
- **Subject:** Enhance development setup with a new management script and updated environment configuration. Added dev.sh for managing services, including starting, stopping, and logging for PostgreSQL and Neo4j. Updated .env.example to clarify database configurations and added Neo4j settings.

**Files Modified & Statistics:**
```
.env.example |  22 ++---
 dev.md       |  50 ++++++++++++
 dev.sh       | 262 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
 3 files changed, 321 insertions(+), 13 deletions(-)
```

---

### 2. Commit `500d807` (`500d80736750d1e2cb1a8aa6e7eebcdd51011de0`)

- **Author:** raghav.singla (`raghav.singla@bfhl.in`)
- **Date:** 2026-08-14 01:11:41 +0530
- **Subject:** application

**Files Modified & Statistics:**
```
.dockerignore                                     |   10 +
 .env.example                                      |   45 +
 .gitignore                                        |    4 +
 CONTRIBUTING.md                                   |  388 +
 Dockerfile                                        |   49 +
 README.md                                         |  135 +-
 docker-compose.yml                                |   70 +
 docker-entrypoint.sh                              |   37 +
 docs/01-overview.md                               |   55 +
 docs/02-architecture.md                           |   86 +
 docs/03-data-model.md                             |   99 +
 docs/04-knowledge-graph.md                        |   87 +
 docs/05-auth.md                                   |   64 +
 docs/06-sync.md                                   |   82 +
 docs/07-rag-query.md                              |   88 +
 docs/08-frontend.md                               |   90 +
 docs/09-deployment.md                             |   69 +
 docs/10-decisions.md                              |  131 +
 docs/11-multi-llm.md                              |  102 +
 docs/12-conversations.md                          |   79 +
 docs/README.md                                    |   56 +
 docs/phases/README.md                             |   53 +
 docs/phases/phase-01-scaffold-and-architecture.md |   50 +
 docs/phases/phase-02-data-layer-and-apis.md       |   71 +
 docs/phases/phase-03-auth-and-integrations.md     |   64 +
 docs/phases/phase-04-ai-rag-and-graph.md          |   85 +
 docs/phases/phase-05-product-features.md          |   74 +
 docs/phases/phase-06-engagement-retention.md      |   94 +
 docs/phases/phase-07-whats-left-and-next.md       |  144 +
 docs/phases/phase-08-azure-devops.md              |   67 +
 package-lock.json                                 | 8959 +++++++++++++++++++++
 package.json                                      |   21 +-
 prisma.config.ts                                  |   12 +
 prisma/schema.prisma                              |  211 +
 src/app/(app)/ask/page.tsx                        |   14 +
 src/app/(app)/dashboard/page.tsx                  |   13 +
 src/app/(app)/graph/page.tsx                      |   14 +
 src/app/(app)/layout.tsx                          |   51 +
 src/app/(app)/page.tsx                            |   14 +
 src/app/(app)/repos/[id]/page.tsx                 |   14 +
 src/app/(app)/repos/page.tsx                      |   14 +
 src/app/(app)/search/page.tsx                     |   13 +
 src/app/(app)/settings/page.tsx                   |   13 +
 src/app/(app)/standup/page.tsx                    |    5 +
 src/app/(app)/work/page.tsx                       |    9 +
 src/app/api/ado/lookup/route.ts                   |   15 +
 src/app/api/ado/route.ts                          |   31 +
 src/app/api/auth/[...nextauth]/route.ts           |    3 +
 src/app/api/conversations/[id]/route.ts           |   56 +
 src/app/api/conversations/route.ts                |   20 +
 src/app/api/engagement/route.ts                   |   10 +
 src/app/api/export/route.ts                       |   40 +
 src/app/api/graph/route.ts                        |   16 +
 src/app/api/health/route.ts                       |   17 +
 src/app/api/logs/[id]/route.ts                    |   28 +
 src/app/api/logs/route.ts                         |   21 +
 src/app/api/models/route.ts                       |    7 +
 src/app/api/notes/[id]/route.ts                   |   26 +
 src/app/api/notes/route.ts                        |   16 +
 src/app/api/query/route.ts                        |   15 +
 src/app/api/recap/route.ts                        |    9 +
 src/app/api/repos/[id]/route.ts                   |   21 +
 src/app/api/repos/route.ts                        |   15 +
 src/app/api/search/route.ts                       |   15 +
 src/app/api/standup/route.ts                      |    9 +
 src/app/api/stats/route.ts                        |    9 +
 src/app/api/sync/route.ts                         |   11 +
 src/app/api/work-items/[id]/route.ts              |   26 +
 src/app/api/work-items/route.ts                   |   26 +
 src/app/globals.css                               |  288 +-
 src/app/layout.tsx                                |    5 +-
 src/app/page.tsx                                  |   65 -
 src/app/signin/page.tsx                           |   54 +
 src/auth.ts                                       |   88 +
 src/components/ado-work-item-linker.tsx           |   64 +
 src/components/app-providers.tsx                  |   12 +
 src/components/ask-view.tsx                       |  379 +
 src/components/badges.tsx                         |   47 +
 src/components/daily-log.tsx                      |  591 ++
 src/components/dashboard-engagement-banner.tsx    |   38 +
 src/components/dashboard-view.tsx                 |  185 +
 src/components/engagement-provider.tsx            |   56 +
 src/components/graph-view.tsx                     |  130 +
 src/components/my-work-view.tsx                   |  264 +
 src/components/nav-engagement.tsx                 |   45 +
 src/components/nav-links.tsx                      |  133 +
 src/components/repo-detail.tsx                    |  425 +
 src/components/repos-view.tsx                     |  150 +
 src/components/search-panel.tsx                   |   81 +
 src/components/settings-view.tsx                  |  145 +
 src/components/standup-card.tsx                   |   57 +
 src/components/standup-view.tsx                   |   77 +
 src/components/sync-button.tsx                    |   68 +
 src/components/toast-provider.tsx                 |   51 +
 src/components/today-header.tsx                   |  143 +
 src/components/weekly-recap-card.tsx              |   62 +
 src/lib/ado/client.ts                             |  140 +
 src/lib/ai/client.ts                              |   95 +
 src/lib/ai/models.ts                              |  127 +
 src/lib/api-client.ts                             |   17 +
 src/lib/engagement.ts                             |  107 +
 src/lib/env.ts                                    |   57 +
 src/lib/neo4j.ts                                  |   40 +
 src/lib/prisma.ts                                 |   17 +
 src/lib/similarity.ts                             |   31 +
 src/server/api-utils.ts                           |   30 +
 src/server/auth-helpers.ts                        |   16 +
 src/server/services/ado.service.ts                |  151 +
 src/server/services/config.service.ts             |   54 +
 src/server/services/conversation.service.ts       |  190 +
 src/server/services/engagement.service.ts         |   60 +
 src/server/services/export.service.ts             |   45 +
 src/server/services/graph.service.ts              |  233 +
 src/server/services/log.service.ts                |  144 +
 src/server/services/note.service.ts               |   97 +
 src/server/services/query.service.ts              |  275 +
 src/server/services/recap.service.ts              |  198 +
 src/server/services/repo.service.ts               |   45 +
 src/server/services/search.service.ts             |  135 +
 src/server/services/stats.service.ts              |  100 +
 src/server/services/sync/azure-devops.ts          |  194 +
 src/server/services/sync/common.ts                |  154 +
 src/server/services/sync/github.ts                |  100 +
 src/server/services/sync/index.ts                 |   94 +
 src/server/services/sync/token.ts                 |   87 +
 src/server/services/work-item.service.ts          |   90 +
 src/types/api.ts                                  |  240 +
 src/types/next-auth.d.ts                          |    7 +
 128 files changed, 19340 insertions(+), 100 deletions(-)
```

---

### 1. Commit `4be822e` (`4be822efb81837d3f11c08cfa696823ee2cd251e`)

- **Author:** raghav.singla (`raghav.singla@bfhl.in`)
- **Date:** 2026-07-29 23:03:23 +0530
- **Subject:** Initial commit from Create Next App

**Files Modified & Statistics:**
```
.gitignore          |  41 +++++++++++++++++++++++++++++++++
 AGENTS.md           |   5 ++++
 CLAUDE.md           |   1 +
 README.md           |  36 +++++++++++++++++++++++++++++
 eslint.config.mjs   |  18 +++++++++++++++
 next.config.ts      |   7 ++++++
 package.json        |  26 +++++++++++++++++++++
 postcss.config.mjs  |   7 ++++++
 public/file.svg     |   1 +
 public/globe.svg    |   1 +
 public/next.svg     |   1 +
 public/vercel.svg   |   1 +
 public/window.svg   |   1 +
 src/app/favicon.ico | Bin 0 -> 25931 bytes
 src/app/globals.css |  26 +++++++++++++++++++++
 src/app/layout.tsx  |  33 ++++++++++++++++++++++++++
 src/app/page.tsx    |  65 ++++++++++++++++++++++++++++++++++++++++++++++++++++
 tsconfig.json       |  34 +++++++++++++++++++++++++++
 18 files changed, 304 insertions(+)
```

---

