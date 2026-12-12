#!/usr/bin/env node

import dotenv from "dotenv";
import path from "path";

// Auto-load environment variables from .env.local and .env without needing DB strings in client configs
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { formatUtcDate } from "../lib/date";
import { embedTextWithQuota } from "../server/services/quota.service";
import { rankBySimilarity } from "../lib/similarity";
import { syncLogEntry, fetchGraph, removeGraphNode } from "../server/services/graph.service";
import { buildStandupExport } from "../server/services/recap.service";
import { answerQuestion } from "../server/services/query.service";
import { createNote, listNotes } from "../server/services/note.service";
import { syncAzureDevops } from "../server/services/sync/azure-devops";
import { getDashboardStats } from "../server/services/stats.service";
import { getAdoPullRequests } from "../server/services/ado.service";
import { getAdoAuth } from "../lib/ado/client";
import { validateApiKey } from "../server/services/api-key.service";

const server = new McpServer({
  name: "devlogger-mcp-server",
  version: "1.0.0",
});

async function requireMcpUser(): Promise<string> {
  const apiKey = process.env.DEVLOGGER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "Missing DEVLOGGER_API_KEY. Generate an API key in DevLogger (/mcp) and set DEVLOGGER_API_KEY."
    );
  }
  const validatedUserId = await validateApiKey(apiKey);
  if (!validatedUserId) {
    throw new Error("Invalid or revoked DEVLOGGER_API_KEY.");
  }
  return validatedUserId;
}

// 1. Get Past Logs
server.tool(
  "devlogger_get_logs",
  "Fetch recent daily work logs, bug fixes, merged PRs, and notes from DevLogger.",
  {
    limit: z.number().optional().describe("Number of logs to retrieve (default: 20)"),
    repoName: z.string().optional().describe("Filter by repository name (e.g. auth-service)"),
    fromDate: z.string().optional().describe("Filter logs on or after YYYY-MM-DD"),
    toDate: z.string().optional().describe("Filter logs on or before YYYY-MM-DD"),
  },
  async ({ limit = 20, repoName, fromDate, toDate }) => {
    try {
      const userId = await requireMcpUser();
      let repoId: string | undefined;

      if (repoName) {
        const repo = await prisma.repo.findFirst({
          where: { userId, name: { contains: repoName, mode: "insensitive" } },
        });
        if (!repo) {
          return { content: [{ type: "text", text: "[]" }] };
        }
        repoId = repo.id;
      }

      const logs = await prisma.logEntry.findMany({
        where: {
          userId,
          ...(repoId ? { repoId } : {}),
          ...(fromDate || toDate
            ? {
                date: {
                  ...(fromDate ? { gte: new Date(fromDate) } : {}),
                  ...(toDate ? { lte: new Date(toDate) } : {}),
                },
              }
            : {}),
        },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        take: limit,
        include: {
          repo: { select: { name: true } },
          workItem: { select: { title: true, type: true, externalRef: true } },
        },
      });

      const formatted = logs.map((l) => ({
        id: l.id,
        date: l.date.toISOString().slice(0, 10),
        content: l.content,
        repo: l.repo?.name ?? null,
        ticket: l.workItem ? `#${l.workItem.externalRef ?? ""} ${l.workItem.title}`.trim() : null,
        tags: l.tags,
      }));

      return {
        content: [{ type: "text", text: JSON.stringify(formatted, null, 2) }],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error fetching logs: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 2. Log Work Entry
server.tool(
  "devlogger_log_work",
  "Record a new work log entry directly into DevLogger with automatic vector embedding and Neo4j graph linking.",
  {
    content: z.string().describe("Log description of what you did (e.g. 'Fixed cache invalidation bug in user-service')"),
    repoName: z.string().optional().describe("Repository name (e.g. 'user-service')"),
    ticketRef: z.string().optional().describe("Azure DevOps / GitHub ticket ID (e.g. '10492')"),
    tags: z.array(z.string()).optional().describe("Optional tags (e.g. ['bugfix', 'redis'])"),
    date: z.string().optional().describe("Date in YYYY-MM-DD format (defaults to today)"),
  },
  async ({ content, repoName, ticketRef, tags = [], date = formatUtcDate(new Date()) }) => {
    try {
      const userId = await requireMcpUser();
      let repoId: string | null = null;
      let workItemId: string | null = null;

      if (repoName) {
        let repo = await prisma.repo.findFirst({
          where: { userId, name: { contains: repoName, mode: "insensitive" } },
        });
        if (!repo) {
          repo = await prisma.repo.create({
            data: { userId, name: repoName },
          });
        }
        repoId = repo.id;
      }

      if (ticketRef) {
        const item = await prisma.workItem.findFirst({
          where: { userId, externalRef: ticketRef },
        });
        if (item) workItemId = item.id;
      }

      const embedding = await embedTextWithQuota(userId, content, "EMBEDDING_MCP");
      const log = await prisma.logEntry.create({
        data: {
          userId,
          content,
          date: new Date(date),
          repoId,
          workItemId,
          tags: tags.map((t) => t.toLowerCase()),
          embedding,
        },
      });

      await syncLogEntry({
        id: log.id,
        userId,
        repoId,
        workItemId,
        date,
        content,
        tags: log.tags,
      });

      return {
        content: [
          {
            type: "text",
            text: `Successfully logged entry #${log.id} for date ${date}. Embedded and synced to Neo4j knowledge graph.`,
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error creating log entry: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 3. Update Existing Log
server.tool(
  "devlogger_update_log",
  "Update an existing daily log entry in DevLogger and re-sync embeddings and knowledge graph.",
  {
    logId: z.string().describe("ID of the log entry to update"),
    content: z.string().optional().describe("New content for the log"),
    tags: z.array(z.string()).optional().describe("New tags list"),
  },
  async ({ logId, content, tags }) => {
    try {
      const userId = await requireMcpUser();
      const existing = await prisma.logEntry.findFirst({ where: { id: logId, userId } });
      if (!existing) return { content: [{ type: "text", text: `Log #${logId} not found.` }], isError: true };

      let embedding: number[] | undefined;
      if (content) {
        const embedded = await embedTextWithQuota(userId, content, "EMBEDDING_MCP");
        if (embedded.length > 0) {
          embedding = embedded;
        }
      }
      const updated = await prisma.logEntry.update({
        where: { id: logId },
        data: {
          content: content ?? undefined,
          tags: tags ? tags.map((t) => t.toLowerCase()) : undefined,
          ...(embedding !== undefined ? { embedding } : {}),
        },
      });

      await syncLogEntry({
        id: updated.id,
        userId,
        repoId: updated.repoId,
        workItemId: updated.workItemId,
        date: formatUtcDate(updated.date),
        content: updated.content,
        tags: updated.tags,
      });

      return {
        content: [{ type: "text", text: `Successfully updated log #${logId}.` }],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error updating log: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 4. Delete Log Entry
server.tool(
  "devlogger_delete_log",
  "Delete a log entry from DevLogger and remove it from the knowledge graph.",
  {
    logId: z.string().describe("ID of the log entry to delete"),
  },
  async ({ logId }) => {
    try {
      const userId = await requireMcpUser();
      const existing = await prisma.logEntry.findFirst({ where: { id: logId, userId } });
      if (!existing) return { content: [{ type: "text", text: `Log #${logId} not found.` }], isError: true };

      await prisma.logEntry.delete({ where: { id: logId } });
      await removeGraphNode("LogEntry", logId, userId);

      return {
        content: [{ type: "text", text: `Successfully deleted log #${logId}.` }],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error deleting log: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 5. Semantic Search
server.tool(
  "devlogger_search",
  "Semantic and keyword search over DevLogger's historical logs, notes, work items, and knowledge graph.",
  {
    query: z.string().describe("Search term or question (e.g. 'how did we fix redis timeout' or 'auth token expiry')"),
    limit: z.number().optional().describe("Max results (default: 10)"),
  },
  async ({ query, limit = 10 }) => {
    try {
      const userId = await requireMcpUser();
      const [logs, notes, workItems, queryEmbedding] = await Promise.all([
        prisma.logEntry.findMany({
          where: { userId },
          orderBy: { date: "desc" },
          take: 200,
          include: { repo: { select: { name: true } } },
        }),
        prisma.note.findMany({
          where: { userId },
          take: 100,
          include: { repo: { select: { name: true } } },
        }),
        prisma.workItem.findMany({
          where: { userId },
          take: 100,
          include: { repo: { select: { name: true } } },
        }),
        embedTextWithQuota(userId, query, "EMBEDDING_MCP"),
      ]);

      const hasEmbeddings = queryEmbedding.length > 0;
      const logHits = (
        hasEmbeddings
          ? rankBySimilarity(queryEmbedding, logs, (l) => l.embedding, limit)
          : logs
              .filter((l) => l.content.toLowerCase().includes(query.toLowerCase()))
              .map((l) => ({ item: l, score: 1 }))
      ).map(({ item: l, score }) => ({
        type: "log",
        id: l.id,
        date: l.date.toISOString().slice(0, 10),
        snippet: l.content,
        repo: l.repo?.name,
        score,
      }));

      const noteHits = (
        hasEmbeddings
          ? rankBySimilarity(queryEmbedding, notes, (n) => n.embedding, Math.ceil(limit / 2))
          : notes
              .filter((n) => (n.title + n.content).toLowerCase().includes(query.toLowerCase()))
              .map((n) => ({ item: n, score: 1 }))
      ).map(({ item: n, score }) => ({
        type: "note",
        id: n.id,
        title: n.title,
        snippet: n.content,
        repo: n.repo?.name,
        score,
      }));

      const workItemHits = (
        hasEmbeddings
          ? rankBySimilarity(queryEmbedding, workItems, (w) => w.embedding, Math.ceil(limit / 2))
          : workItems
              .filter((w) =>
                `${w.title} ${w.description ?? ""} ${w.externalRef ?? ""}`
                  .toLowerCase()
                  .includes(query.toLowerCase())
              )
              .map((w) => ({ item: w, score: 1 }))
      ).map(({ item: w, score }) => ({
        type: "workItem",
        id: w.id,
        externalRef: w.externalRef,
        title: w.title,
        status: w.status,
        repo: w.repo?.name,
        score,
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ logs: logHits, notes: noteHits, workItems: workItemHits }, null, 2),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error searching knowledge: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 6. Ask AI (Dual RAG with Citations)
server.tool(
  "devlogger_ask_ai",
  "Ask DevLogger's citation-backed RAG engine a natural language question about past engineering work, bug fixes, or architecture.",
  {
    question: z.string().describe("Your question (e.g. 'What did we ship in payment-gateway last sprint?')"),
    repoName: z.string().optional().describe("Optional repository name to focus on"),
  },
  async ({ question, repoName }) => {
    try {
      const userId = await requireMcpUser();
      let repoId: string | undefined;
      if (repoName) {
        const repo = await prisma.repo.findFirst({
          where: { userId, name: { contains: repoName, mode: "insensitive" } },
        });
        if (repo) repoId = repo.id;
      }

      const result = await answerQuestion(userId, { question, repoId });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error querying AI: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 7. Query Ticket Context (Rich Context: Acceptance Criteria, Repro Steps, Severity, Comments, Logs)
server.tool(
  "devlogger_query_ticket",
  "Fetch detailed context for an Azure DevOps or GitHub work item/story including acceptance criteria, repro steps, severity, comments, linked logs, and repository.",
  {
    ticketRefOrTitle: z.string().describe("Story/Bug ID (e.g. '12345') or title snippet (e.g. 'JWT Refresh')"),
  },
  async ({ ticketRefOrTitle }) => {
    try {
      const userId = await requireMcpUser();
      const item = await prisma.workItem.findFirst({
        where: {
          userId,
          OR: [
            { externalRef: ticketRefOrTitle },
            { title: { contains: ticketRefOrTitle, mode: "insensitive" } },
          ],
        },
        include: {
          repo: true,
          logs: {
            orderBy: { date: "desc" },
            take: 10,
          },
        },
      });

      if (!item) {
        return {
          content: [{ type: "text", text: `No ticket found matching "${ticketRefOrTitle}".` }],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                id: item.id,
                externalRef: item.externalRef,
                title: item.title,
                type: item.type,
                status: item.status,
                severity: item.severity,
                priority: item.priority,
                projectName: item.projectName,
                iterationPath: item.iterationPath,
                areaPath: item.areaPath,
                assignedTo: item.assignedTo,
                createdBy: item.createdBy,
                devOwner: item.devOwner,
                qaOwner: item.qaOwner,
                boardColumn: item.boardColumn,
                description: item.description,
                acceptanceCriteria: item.acceptanceCriteria,
                reproSteps: item.reproSteps,
                comments: item.commentsJson,
                repo: item.repo?.name ?? null,
                linkedLogs: item.logs.map((l) => ({
                  date: l.date.toISOString().slice(0, 10),
                  content: l.content,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error querying ticket: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 8. Get Work Items / Backlog (Filtered)
server.tool(
  "devlogger_get_work_items",
  "Fetch Azure DevOps or GitHub backlog items, filterable by type (BUG, STORY, TASK), status, sprint iteration, severity, or project.",
  {
    type: z.enum(["BUG", "STORY", "TASK"]).optional().describe("Filter by work item type"),
    status: z.enum(["OPEN", "IN_PROGRESS", "DONE"]).optional().describe("Filter by status"),
    projectName: z.string().optional().describe("Filter by project name"),
    iterationPath: z.string().optional().describe("Filter by sprint iteration path"),
    severity: z.string().optional().describe("Filter by severity (e.g. '1 - Critical', '2 - High')"),
    limit: z.number().optional().describe("Max items to return (default: 20)"),
  },
  async ({ type, status, projectName, iterationPath, severity, limit = 20 }) => {
    try {
      const userId = await requireMcpUser();
      const items = await prisma.workItem.findMany({
        where: {
          userId,
          ...(type ? { type } : {}),
          ...(status ? { status } : {}),
          ...(projectName ? { projectName } : {}),
          ...(iterationPath ? { iterationPath } : {}),
          ...(severity ? { severity } : {}),
        },
        orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
        take: limit,
        include: { repo: { select: { name: true } } },
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              items.map((it) => ({
                id: it.id,
                externalRef: it.externalRef,
                title: it.title,
                type: it.type,
                status: it.status,
                severity: it.severity,
                priority: it.priority,
                projectName: it.projectName,
                iterationPath: it.iterationPath,
                assignedTo: it.assignedTo,
                devOwner: it.devOwner,
                repo: it.repo?.name,
                url: it.url,
              })),
              null,
              2
            ),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error fetching work items: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 9. Trigger Azure DevOps Sync
server.tool(
  "devlogger_sync_ado",
  "Trigger an automated 1-click sync of your assigned Azure DevOps work items and repositories.",
  {},
  async () => {
    try {
      const userId = await requireMcpUser();
      const auth = await getAdoAuth(userId);
      if (!auth) {
        return {
          content: [{ type: "text", text: "Azure DevOps credentials not configured. Please set AZURE_DEVOPS_ORG / PAT in .env." }],
          isError: true,
        };
      }
      const syncResult = await syncAzureDevops(userId, auth.token, auth.org, auth.auth);
      return {
        content: [
          {
            type: "text",
            text: `Sync completed: Imported ${syncResult.workItems} work items across ${syncResult.repos} repos.`,
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error syncing ADO: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 10. Get Pull Requests (ADO)
server.tool(
  "devlogger_get_pull_requests",
  "Retrieve active and recent Pull Requests from Azure DevOps repositories to associate code reviews and PR context with daily work.",
  {
    projectName: z.string().optional().describe("Azure DevOps project name"),
    repoId: z.string().optional().describe("Azure DevOps repository ID or name"),
  },
  async ({ projectName, repoId }) => {
    try {
      const userId = await requireMcpUser();
      const prs = await getAdoPullRequests(userId, projectName, repoId);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(prs, null, 2),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error fetching pull requests: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 9. Generate Standup Recap
server.tool(
  "devlogger_get_standup",
  "Generate a structured daily standup recap based on yesterday and today's logged work.",
  {},
  async () => {
    try {
      const userId = await requireMcpUser();
      const standup = await buildStandupExport(userId);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(standup, null, 2),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error generating standup: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 10. List Repositories
server.tool(
  "devlogger_list_repos",
  "List all tracked repositories, active tickets, and recent activity count.",
  {},
  async () => {
    try {
      const userId = await requireMcpUser();
      const repos = await prisma.repo.findMany({
        where: { userId },
        include: {
          _count: {
            select: { logs: true, workItems: true, notes: true },
          },
        },
        orderBy: { name: "asc" },
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              repos.map((r) => ({
                id: r.id,
                name: r.name,
                url: r.url,
                logCount: r._count.logs,
                ticketCount: r._count.workItems,
                notesCount: r._count.notes,
              })),
              null,
              2
            ),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error listing repositories: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 11. Create Architectural Note
server.tool(
  "devlogger_create_note",
  "Create an architectural markdown note, RFC, or runbook linked to a repository and knowledge graph.",
  {
    title: z.string().describe("Title of the note (e.g. 'Auth Refresh Token Architecture')"),
    content: z.string().describe("Markdown content of the note"),
    repoName: z.string().optional().describe("Optional repo to link the note to"),
    tags: z.array(z.string()).optional().describe("Optional tags"),
  },
  async ({ title, content, repoName, tags = [] }) => {
    try {
      const userId = await requireMcpUser();
      let repoId: string | undefined;
      if (repoName) {
        const repo = await prisma.repo.findFirst({
          where: { userId, name: { contains: repoName, mode: "insensitive" } },
        });
        if (repo) repoId = repo.id;
      }

      const note = await createNote(userId, { title, content, repoId, tags });
      return {
        content: [
          {
            type: "text",
            text: `Successfully created note "${note.title}" (#${note.id}) and synced to Neo4j graph.`,
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error creating note: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 12. List Notes
server.tool(
  "devlogger_list_notes",
  "Fetch recent architectural notes, RFCs, and runbooks.",
  {
    repoName: z.string().optional().describe("Filter notes by repository name"),
  },
  async ({ repoName }) => {
    try {
      const userId = await requireMcpUser();
      let repoId: string | undefined;
      if (repoName) {
        const repo = await prisma.repo.findFirst({
          where: { userId, name: { contains: repoName, mode: "insensitive" } },
        });
        if (repo) repoId = repo.id;
      }

      const notes = await listNotes(userId, repoId);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              notes.map((n) => ({
                id: n.id,
                title: n.title,
                repo: n.repo?.name ?? null,
                tags: n.tags,
                updatedAt: n.updatedAt,
                preview: n.content.slice(0, 200),
              })),
              null,
              2
            ),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error listing notes: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 13. Get Neo4j Knowledge Graph Data
server.tool(
  "devlogger_get_knowledge_graph",
  "Fetch the entire interactive Neo4j knowledge graph (nodes, relationships, tags, and repos) for visualization or reasoning.",
  {},
  async () => {
    try {
      const userId = await requireMcpUser();
      const graph = await fetchGraph(userId);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(graph ?? { nodes: [], links: [] }, null, 2),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error fetching graph: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

// 14. Get Summary Statistics
server.tool(
  "devlogger_get_stats",
  "Get dashboard velocity stats, current streaks, active days, and work item breakdowns.",
  {},
  async () => {
    try {
      const userId = await requireMcpUser();
      const stats = await getDashboardStats(userId);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(stats, null, 2),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error fetching stats: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("DevLogger MCP Server is running over stdio with 14 tools.");
}

main().catch((err) => {
  console.error("Fatal error in DevLogger MCP Server:", err);
  process.exit(1);
});
