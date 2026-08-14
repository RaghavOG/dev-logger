/**
 * OpenAPI 3.1.0 Specification Generator for DevLogger
 */

export function getOpenApiSpec() {
  return {
    openapi: "3.1.0",
    info: {
      title: "DevLogger Enterprise Engineering API",
      version: "1.0.0",
      description:
        "Complete REST API specification for DevLogger — Enterprise Engineering Intelligence Platform & Collective Memory Hub. Supports Session Cookies and SHA-256 x-api-key authentication.",
      contact: {
        name: "DevLogger Team",
        url: "https://github.com/your-org/dev-logger",
      },
    },
    servers: [
      {
        url: "http://localhost:3000",
        description: "Local Development Server",
      },
      {
        url: "https://devlogger.yourcompany.com",
        description: "Production Enterprise Server",
      },
    ],
    tags: [
      { name: "Auth & Keys", description: "API Key generation & OAuth authentication" },
      { name: "Work Logs", description: "Daily work log CRUD and automatic vector embeddings" },
      { name: "Notes & RFCs", description: "Architectural markdown runbooks and documentation" },
      { name: "Repositories", description: "Tracked Git repositories and workload insights" },
      { name: "Work Items", description: "Azure DevOps & GitHub story and bug tracking" },
      { name: "AI RAG & Search", description: "Dual retrieval RAG search with citation sources" },
      { name: "Knowledge Graph", description: "Neo4j entity relationships and graph queries" },
      { name: "Standup & Appraisals", description: "Daily standup generator and quarterly promotion packets" },
      { name: "Admin & Cost Governance", description: "Org-wide LLM token spend, budget management & user RBAC" },
      { name: "Analytics & System", description: "Activity heatmaps, streaks, engagement, and diagnostics" },
    ],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: "apiKey",
          in: "header",
          name: "x-api-key",
          description: "Personal API Key starting with dl_live_",
        },
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          description: "Personal API Key passed as Bearer token",
        },
      },
      schemas: {
        LogDto: {
          type: "object",
          properties: {
            id: { type: "string" },
            content: { type: "string" },
            date: { type: "string", format: "date-time" },
            tags: { type: "array", items: { type: "string" } },
            repoId: { type: "string", nullable: true },
            repo: {
              type: "object",
              nullable: true,
              properties: {
                id: { type: "string" },
                name: { type: "string" },
              },
            },
            workItemId: { type: "string", nullable: true },
            workItem: {
              type: "object",
              nullable: true,
              properties: {
                id: { type: "string" },
                title: { type: "string" },
                externalRef: { type: "string" },
                type: { type: "string", enum: ["BUG", "STORY", "TASK"] },
                status: { type: "string", enum: ["OPEN", "IN_PROGRESS", "DONE", "BLOCKED"] },
              },
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
          required: ["id", "content", "date", "tags", "createdAt", "updatedAt"],
        },
        CreateLogInput: {
          type: "object",
          properties: {
            content: { type: "string", minLength: 1 },
            date: { type: "string", format: "date" },
            repoId: { type: "string" },
            workItemId: { type: "string" },
            tags: { type: "array", items: { type: "string" } },
          },
          required: ["content"],
        },
        NoteDto: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            content: { type: "string" },
            tags: { type: "array", items: { type: "string" } },
            repoId: { type: "string", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
          required: ["id", "title", "content", "tags", "createdAt", "updatedAt"],
        },
        CreateNoteInput: {
          type: "object",
          properties: {
            title: { type: "string", minLength: 1 },
            content: { type: "string", minLength: 1 },
            repoId: { type: "string" },
            tags: { type: "array", items: { type: "string" } },
          },
          required: ["title", "content"],
        },
        ApiKeyDto: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            maskedKey: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            lastUsedAt: { type: "string", format: "date-time", nullable: true },
          },
          required: ["id", "name", "maskedKey", "createdAt"],
        },
        AppraisalPacket: {
          type: "object",
          properties: {
            period: { type: "string" },
            year: { type: "integer" },
            quarter: { type: "string", enum: ["Q1", "Q2", "Q3", "Q4", "FULL"] },
            startDate: { type: "string", format: "date-time" },
            endDate: { type: "string", format: "date-time" },
            stats: {
              type: "object",
              properties: {
                totalLogs: { type: "integer" },
                activeDays: { type: "integer" },
                completedStories: { type: "integer" },
                resolvedBugs: { type: "integer" },
                resolvedBlockers: { type: "integer" },
                activeReposCount: { type: "integer" },
              },
            },
            markdown: { type: "string" },
          },
          required: ["period", "year", "quarter", "stats", "markdown"],
        },
        StandupDto: {
          type: "object",
          properties: {
            markdown: { type: "string" },
            plain: { type: "string" },
            generatedAt: { type: "string", format: "date-time" },
          },
          required: ["markdown", "plain", "generatedAt"],
        },
        QueryRequest: {
          type: "object",
          properties: {
            question: { type: "string", minLength: 1 },
            repoId: { type: "string" },
            chatModelId: { type: "string" },
            conversationId: { type: "string" },
          },
          required: ["question"],
        },
        QueryResponse: {
          type: "object",
          properties: {
            conversationId: { type: "string" },
            userMessageId: { type: "string" },
            assistantMessageId: { type: "string" },
            answer: { type: "string" },
            sources: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  kind: { type: "string", enum: ["log", "note", "workItem"] },
                  id: { type: "string" },
                  title: { type: "string" },
                  date: { type: "string" },
                  repoName: { type: "string" },
                },
              },
            },
          },
          required: ["conversationId", "answer", "sources"],
        },
      },
    },
    security: [{ ApiKeyAuth: [] }, { BearerAuth: [] }],
    paths: {
      "/api/logs": {
        get: {
          tags: ["Work Logs"],
          summary: "List historical work logs",
          description: "Retrieve chronological developer work logs with optional repo and date range filters.",
          parameters: [
            { name: "repoId", in: "query", schema: { type: "string" }, description: "Filter by repository UUID" },
            { name: "from", in: "query", schema: { type: "string", format: "date" }, description: "Start date (YYYY-MM-DD)" },
            { name: "to", in: "query", schema: { type: "string", format: "date" }, description: "End date (YYYY-MM-DD)" },
          ],
          responses: {
            "200": {
              description: "List of log entries",
              content: {
                "application/json": {
                  schema: { type: "array", items: { $ref: "#/components/schemas/LogDto" } },
                },
              },
            },
          },
        },
        post: {
          tags: ["Work Logs"],
          summary: "Create daily work log",
          description: "Record a new daily work log. Automatically generates 1536-dim vector embedding in pgvector and syncs entities with Neo4j.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateLogInput" },
              },
            },
          },
          responses: {
            "201": {
              description: "Log entry created successfully",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/LogDto" },
                },
              },
            },
          },
        },
      },
      "/api/appraisal": {
        get: {
          tags: ["Standup & Appraisals"],
          summary: "Generate 1-Click Quarterly Appraisal Review Packet",
          description: "Aggregates delivered user stories, merged features, resolved bugs, and blockers into an appraisal packet.",
          parameters: [
            { name: "year", in: "query", schema: { type: "integer", default: 2026 }, description: "Appraisal year" },
            { name: "quarter", in: "query", schema: { type: "string", enum: ["Q1", "Q2", "Q3", "Q4", "FULL"], default: "Q1" }, description: "Quarter selection" },
            { name: "format", in: "query", schema: { type: "string", enum: ["json", "markdown"], default: "json" }, description: "Response format" },
          ],
          responses: {
            "200": {
              description: "Appraisal packet data or downloadable markdown",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/AppraisalPacket" },
                },
                "text/markdown": {
                  schema: { type: "string" },
                },
              },
            },
          },
        },
      },
      "/api/standup": {
        get: {
          tags: ["Standup & Appraisals"],
          summary: "Generate Daily Morning Standup",
          description: "Auto-formats yesterday's shipped items, today's focus, and open blockers for Slack/Teams.",
          responses: {
            "200": {
              description: "Structured standup recap",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/StandupDto" },
                },
              },
            },
          },
        },
      },
      "/api/query": {
        post: {
          tags: ["AI RAG & Search"],
          summary: "Ask AI Dual RAG Chat",
          description: "Answers developer questions across past engineering logs and notes with citation grounding.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/QueryRequest" },
              },
            },
          },
          responses: {
            "200": {
              description: "AI Answer with citations",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/QueryResponse" },
                },
              },
            },
          },
        },
      },
      "/api/search": {
        get: {
          tags: ["AI RAG & Search"],
          summary: "Dense Semantic & Keyword Vector Search",
          description: "Hybrid search across logs, notes, and imported work items.",
          parameters: [
            { name: "q", in: "query", required: true, schema: { type: "string" }, description: "Search query string" },
            { name: "limit", in: "query", schema: { type: "integer", default: 15 }, description: "Maximum search hits" },
          ],
          responses: {
            "200": {
              description: "Ranked search results",
            },
          },
        },
      },
      "/api/graph": {
        get: {
          tags: ["Knowledge Graph"],
          summary: "Fetch Neo4j Entity Relationship Graph",
          description: "Returns nodes and relationship links connecting Developer, Repos, WorkItems, Logs, and Tags.",
          parameters: [
            { name: "repoId", in: "query", schema: { type: "string" } },
            { name: "limit", in: "query", schema: { type: "integer", default: 150 } },
          ],
          responses: {
            "200": {
              description: "Graph nodes and links dataset",
            },
          },
        },
      },
      "/api/keys": {
        get: {
          tags: ["Auth & Keys"],
          summary: "List user API keys",
          description: "Lists all active SHA-256 hashed API keys for MCP and external clients.",
          responses: {
            "200": {
              description: "List of API keys",
              content: {
                "application/json": {
                  schema: { type: "array", items: { $ref: "#/components/schemas/ApiKeyDto" } },
                },
              },
            },
          },
        },
        post: {
          tags: ["Auth & Keys"],
          summary: "Generate new API Key",
          description: "Generates a new dl_live_ key (returned in plaintext only once).",
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { name: { type: "string" } },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Created key details including plaintext token",
            },
          },
        },
      },
      "/api/quota": {
        get: {
          tags: ["Admin & Cost Governance"],
          summary: "Get Personal User Quota & Current Month Spend",
          description: "Fetches the current user's monthly budget, token limit, current spend, and billing cycle reset date.",
          responses: {
            "200": {
              description: "User quota and spend summary",
            },
          },
        },
      },
      "/api/admin/stats": {
        get: {
          tags: ["Admin & Cost Governance"],
          summary: "Get Org-Wide LLM Spend & Token Analytics",
          description: "Returns total USD spend, model cost distribution, 30-day daily spend history, and top spending engineers. Requires ADMIN or SUPER_ADMIN.",
          responses: {
            "200": {
              description: "Admin overview statistics",
            },
          },
        },
      },
      "/api/admin/users": {
        get: {
          tags: ["Admin & Cost Governance"],
          summary: "List Managed Users with Roles & Quotas",
          description: "Returns paginated list of users, their roles, budgets, and current monthly spend. Requires ADMIN or SUPER_ADMIN.",
          responses: {
            "200": {
              description: "List of users with quota details",
            },
          },
        },
      },
      "/api/admin/users/{id}": {
        put: {
          tags: ["Admin & Cost Governance"],
          summary: "Update User Role, Budget & Quotas",
          description: "Configures monthly budget ($), token cap, role promotion, access blocking, or resets monthly spend. Requires ADMIN or SUPER_ADMIN.",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
              description: "User ID to update",
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    role: { type: "string", enum: ["USER", "ADMIN", "SUPER_ADMIN"] },
                    monthlyBudgetUsd: { type: "number" },
                    tokenQuotaMonthly: { type: "number" },
                    isQuotaBlocked: { type: "boolean" },
                    resetUsage: { type: "boolean" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Updated user record",
            },
          },
        },
      },
      "/api/admin/users/{id}/usage": {
        get: {
          tags: ["Admin & Cost Governance"],
          summary: "Get Single User Detailed LLM Usage Breakdown",
          description: "Returns an engineer's per-model token breakdown, dollar cost, and recent query audit log. Requires ADMIN or SUPER_ADMIN.",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
              description: "User ID to inspect",
            },
          ],
          responses: {
            "200": {
              description: "User usage and query breakdown",
            },
          },
        },
      },
      "/api/admin/logs": {
        get: {
          tags: ["Admin & Cost Governance"],
          summary: "Live LLM Invocations Audit Log Stream",
          description: "Real-time stream of all LLM and embedding calls across the organization with model, tokens, USD cost, latency, and status.",
          responses: {
            "200": {
              description: "LLM call logs audit trail",
            },
          },
        },
      },
      "/api/admin/logs/export": {
        get: {
          tags: ["Admin & Cost Governance"],
          summary: "Export Full LLM Audit Logs as CSV",
          description: "Generates a downloadable CSV export of all token spend and invocations for finance reconciliation. Requires ADMIN or SUPER_ADMIN.",
          responses: {
            "200": {
              description: "CSV file content",
              content: {
                "text/csv": {
                  schema: { type: "string" },
                },
              },
            },
          },
        },
      },
      "/api/admin/settings": {
        get: {
          tags: ["Admin & Cost Governance"],
          summary: "Get Org-Wide AI Governance Policies",
          description: "Returns global emergency killswitch status and default new-user quota settings. Requires ADMIN or SUPER_ADMIN.",
          responses: {
            "200": {
              description: "System settings map",
            },
          },
        },
        put: {
          tags: ["Admin & Cost Governance"],
          summary: "Update Global AI Policies & Emergency Killswitch",
          description: "Toggles emergency org-wide LLM killswitch or sets default user quotas. Requires SUPER_ADMIN.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    key: { type: "string" },
                    value: { type: "string" },
                  },
                  required: ["key", "value"],
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Updated setting",
            },
          },
        },
      },
      "/api/health": {
        get: {
          tags: ["Analytics & System"],
          summary: "System Diagnostics & Health Check",
          description: "Checks Postgres connection, Neo4j status, LLM availability, and OAuth providers.",
          security: [],
          responses: {
            "200": {
              description: "System health status",
            },
          },
        },
      },
    },
  };
}
