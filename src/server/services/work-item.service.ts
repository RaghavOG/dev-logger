import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertRepoOwnedByUser } from "@/server/ownership";
import { removeGraphNode, syncWorkItem } from "@/server/services/graph.service";

export const createWorkItemSchema = z.object({
  title: z.string().trim().min(1).max(300),
  type: z.enum(["BUG", "STORY", "TASK"]).default("TASK"),
  status: z.enum(["OPEN", "IN_PROGRESS", "DONE"]).default("OPEN"),
  repoId: z.string().optional(),
  externalRef: z.string().trim().max(100).optional(),
});

export const updateWorkItemSchema = createWorkItemSchema.partial();

export async function listWorkItems(
  userId: string,
  filters: { repoId?: string; source?: "MANUAL" | "GITHUB" | "AZURE_DEVOPS" } = {}
) {
  return prisma.workItem.findMany({
    where: {
      userId,
      ...(filters.repoId ? { repoId: filters.repoId } : {}),
      ...(filters.source ? { source: filters.source } : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: { repo: { select: { id: true, name: true } } },
    omit: { embedding: true },
  });
}

export async function createWorkItem(
  userId: string,
  input: z.infer<typeof createWorkItemSchema>
) {
  await assertRepoOwnedByUser(userId, input.repoId);

  const item = await prisma.workItem.create({
    data: {
      userId,
      title: input.title,
      type: input.type,
      status: input.status,
      repoId: input.repoId || null,
      externalRef: input.externalRef || null,
    },
  });
  await syncWorkItem({
    id: item.id,
    userId,
    repoId: item.repoId,
    title: item.title,
    type: item.type,
    status: item.status,
  });
  return item;
}

export async function updateWorkItem(
  userId: string,
  id: string,
  input: z.infer<typeof updateWorkItemSchema>
) {
  const existing = await prisma.workItem.findFirst({ where: { id, userId } });
  if (!existing) return null;

  await assertRepoOwnedByUser(userId, input.repoId);

  const item = await prisma.workItem.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.repoId !== undefined ? { repoId: input.repoId || null } : {}),
      ...(input.externalRef !== undefined
        ? { externalRef: input.externalRef || null }
        : {}),
    },
  });
  await syncWorkItem({
    id: item.id,
    userId,
    repoId: item.repoId,
    title: item.title,
    type: item.type,
    status: item.status,
  });
  return item;
}

export async function deleteWorkItem(userId: string, id: string): Promise<boolean> {
  const deleted = await prisma.workItem.deleteMany({ where: { id, userId } });
  if (deleted.count === 0) return false;
  await removeGraphNode("WorkItem", id, userId);
  return true;
}
