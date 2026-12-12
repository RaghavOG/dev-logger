import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { formatUtcDate } from "@/lib/date";
import { assertRepoOwnedByUser, assertWorkItemOwnedByUser } from "@/server/ownership";
import { removeGraphNode, syncLogEntry } from "@/server/services/graph.service";
import { getAdoAuth } from "@/lib/ado/client";
import { fetchAndUpsertAdoWorkItem } from "@/server/services/sync/azure-devops";
import { embedTextWithQuota } from "@/server/services/quota.service";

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
  await assertRepoOwnedByUser(userId, input.repoId);

  let resolvedWorkItemId: string | null = input.workItemId || null;

  // Handle ADO item that was selected live from autocomplete (e.g. "ado-12345")
  if (resolvedWorkItemId?.startsWith("ado-")) {
    const adoIdStr = resolvedWorkItemId.replace("ado-", "");
    const adoNum = Number(adoIdStr);
    resolvedWorkItemId = null;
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
  } else {
    await assertWorkItemOwnedByUser(userId, resolvedWorkItemId);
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

  const embedding = await embedTextWithQuota(userId, input.content, "EMBEDDING_LOG");

  const log = await prisma.logEntry.create({
    data: {
      userId,
      content: input.content,
      date: new Date(input.date),
      repoId: input.repoId || null,
      workItemId: resolvedWorkItemId,
      tags: input.tags.map((t) => t.toLowerCase()),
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

  await assertRepoOwnedByUser(userId, input.repoId);
  await assertWorkItemOwnedByUser(userId, input.workItemId);

  const contentChanged =
    input.content !== undefined && input.content !== existing.content;

  let embedding: number[] | undefined = undefined;
  if (contentChanged) {
    const embedded = await embedTextWithQuota(userId, input.content!, "EMBEDDING_LOG");
    if (embedded.length > 0) {
      embedding = embedded;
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
    date: formatUtcDate(log.date),
    content: log.content,
    tags: log.tags,
  });

  return log;
}

export async function deleteLog(userId: string, id: string) {
  const existing = await prisma.logEntry.findFirst({ where: { id, userId } });
  if (!existing) return false;

  await prisma.logEntry.delete({ where: { id } });
  await removeGraphNode("LogEntry", id, userId);
  return true;
}
