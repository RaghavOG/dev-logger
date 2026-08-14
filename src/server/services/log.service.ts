import { z } from "zod";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { embedTextWithUsage } from "@/lib/ai/client";
import { removeGraphNode, syncLogEntry } from "@/server/services/graph.service";
import { getAdoAuth } from "@/lib/ado/client";
import { fetchAndUpsertAdoWorkItem } from "@/server/services/sync/azure-devops";
import { recordLlmUsage } from "@/server/services/quota.service";

export const createLogSchema = z.object({
  content: z.string().trim().min(1).max(5000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD"),
  repoId: z.string().optional(),
  workItemId: z.string().optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(10).default([]),
});

export const updateLogSchema = createLogSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field required" }
);

export interface ListLogsFilter {
  repoId?: string;
  from?: string;
  to?: string;
  limit?: number;
}

export async function listLogs(userId: string, filter: ListLogsFilter = {}) {
  return prisma.logEntry.findMany({
    where: {
      userId,
      ...(filter.repoId ? { repoId: filter.repoId } : {}),
      ...(filter.from || filter.to
        ? {
            date: {
              ...(filter.from ? { gte: new Date(filter.from) } : {}),
              ...(filter.to ? { lte: new Date(filter.to) } : {}),
            },
          }
        : {}),
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: filter.limit ?? 200,
    include: {
      repo: { select: { id: true, name: true } },
      workItem: { select: { id: true, title: true, type: true, status: true, externalRef: true } },
    },
    omit: { embedding: true },
  });
}

export async function createLog(
  userId: string,
  input: z.infer<typeof createLogSchema>
) {
  let resolvedWorkItemId: string | null = input.workItemId || null;

  // Handle ADO item that was selected live from autocomplete (e.g. "ado-12345")
  if (resolvedWorkItemId?.startsWith("ado-")) {
    const adoIdStr = resolvedWorkItemId.replace("ado-", "");
    const adoNum = Number(adoIdStr);
    if (!Number.isNaN(adoNum)) {
      try {
        const auth = await getAdoAuth(userId);
        if (auth) {
          const item = await fetchAndUpsertAdoWorkItem(auth, userId, adoNum);
          if (item) resolvedWorkItemId = item.id;
        }
      } catch (err) {
        console.error("Failed to auto-ingest ADO work item during log creation:", err);
      }
    }
  }

  // Auto-detect #(\d{4,}) in content if no workItemId was explicitly set
  if (!resolvedWorkItemId) {
    const match = input.content.match(/#(\d{4,})/);
    if (match) {
      const storyRef = match[1];
      const existing = await prisma.workItem.findFirst({
        where: { userId, externalRef: storyRef },
      });
      if (existing) {
        resolvedWorkItemId = existing.id;
      }
    }
  }

  const startEmbed = Date.now();
  const embedResult = await embedTextWithUsage(input.content);
  const latencyMs = Date.now() - startEmbed;

  if (embedResult.embedding.length > 0) {
    await recordLlmUsage(userId, {
      model: embedResult.model,
      endpoint: "EMBEDDING",
      promptTokens: embedResult.promptTokens,
      totalTokens: embedResult.totalTokens,
      latencyMs,
      status: "SUCCESS",
    });
  }

  const log = await prisma.logEntry.create({
    data: {
      userId,
      content: input.content,
      date: new Date(input.date),
      repoId: input.repoId || null,
      workItemId: resolvedWorkItemId,
      tags: input.tags.map((t) => t.toLowerCase()),
      embedding: embedResult.embedding,
    },
    include: {
      repo: { select: { id: true, name: true } },
      workItem: { select: { id: true, title: true, type: true, status: true, externalRef: true } },
    },
    omit: { embedding: true },
  });

  await syncLogEntry({
    id: log.id,
    userId,
    repoId: log.repoId,
    workItemId: log.workItemId,
    date: input.date,
    content: log.content,
    tags: log.tags,
  });

  return log;
}

export async function updateLog(
  userId: string,
  id: string,
  input: z.infer<typeof updateLogSchema>
) {
  const existing = await prisma.logEntry.findFirst({ where: { id, userId } });
  if (!existing) return null;

  const contentChanged =
    input.content !== undefined && input.content !== existing.content;

  let embedding: number[] | undefined = undefined;
  if (contentChanged) {
    const startEmbed = Date.now();
    const embedResult = await embedTextWithUsage(input.content!);
    const latencyMs = Date.now() - startEmbed;
    if (embedResult.embedding.length > 0) {
      await recordLlmUsage(userId, {
        model: embedResult.model,
        endpoint: "EMBEDDING",
        promptTokens: embedResult.promptTokens,
        totalTokens: embedResult.totalTokens,
        latencyMs,
        status: "SUCCESS",
      });
      embedding = embedResult.embedding;
    }
  }

  const log = await prisma.logEntry.update({
    where: { id },
    data: {
      content: input.content,
      date: input.date ? new Date(input.date) : undefined,
      repoId: input.repoId !== undefined ? input.repoId || null : undefined,
      workItemId:
        input.workItemId !== undefined ? input.workItemId || null : undefined,
      tags: input.tags ? input.tags.map((t) => t.toLowerCase()) : undefined,
      embedding,
    },
    include: {
      repo: { select: { id: true, name: true } },
      workItem: { select: { id: true, title: true, type: true, status: true, externalRef: true } },
    },
    omit: { embedding: true },
  });

  await syncLogEntry({
    id: log.id,
    userId,
    repoId: log.repoId,
    workItemId: log.workItemId,
    date: format(log.date, "yyyy-MM-dd"),
    content: log.content,
    tags: log.tags,
  });

  return log;
}

export async function deleteLog(userId: string, id: string) {
  const existing = await prisma.logEntry.findFirst({ where: { id, userId } });
  if (!existing) return false;

  await prisma.logEntry.delete({ where: { id } });
  await removeGraphNode("LogEntry", id);
  return true;
}
