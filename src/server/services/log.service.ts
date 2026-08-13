import { z } from "zod";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { embedText } from "@/lib/ai/client";
import { removeGraphNode, syncLogEntry } from "@/server/services/graph.service";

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
      workItem: { select: { id: true, title: true, type: true, status: true } },
    },
    omit: { embedding: true },
  });
}

export async function createLog(
  userId: string,
  input: z.infer<typeof createLogSchema>
) {
  const embedding = await embedText(input.content);

  const log = await prisma.logEntry.create({
    data: {
      userId,
      content: input.content,
      date: new Date(input.date),
      repoId: input.repoId || null,
      workItemId: input.workItemId || null,
      tags: input.tags.map((t) => t.toLowerCase()),
      embedding,
    },
    include: {
      repo: { select: { id: true, name: true } },
      workItem: { select: { id: true, title: true, type: true, status: true } },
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
  const embedding = contentChanged ? await embedText(input.content!) : undefined;

  const log = await prisma.logEntry.update({
    where: { id },
    data: {
      ...(input.content !== undefined ? { content: input.content } : {}),
      ...(input.date !== undefined ? { date: new Date(input.date) } : {}),
      ...(input.repoId !== undefined ? { repoId: input.repoId || null } : {}),
      ...(input.workItemId !== undefined
        ? { workItemId: input.workItemId || null }
        : {}),
      ...(input.tags !== undefined
        ? { tags: input.tags.map((t) => t.toLowerCase()) }
        : {}),
      ...(embedding !== undefined ? { embedding } : {}),
    },
    include: {
      repo: { select: { id: true, name: true } },
      workItem: {
        select: {
          id: true,
          title: true,
          type: true,
          status: true,
          externalRef: true,
        },
      },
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
  await prisma.logEntry.deleteMany({ where: { id, userId } });
  await removeGraphNode("LogEntry", id);
}
