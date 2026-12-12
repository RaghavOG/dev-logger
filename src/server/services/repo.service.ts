import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isSafeHttpUrl } from "@/lib/url";
import { removeGraphNode, syncRepo } from "@/server/services/graph.service";

export const createRepoSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  url: z
    .string()
    .trim()
    .refine((val) => val === "" || isSafeHttpUrl(val), {
      message: "URL must start with http:// or https://",
    })
    .optional()
    .or(z.literal("")),
});

export async function listRepos(userId: string) {
  return prisma.repo.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { logs: true, notes: true, workItems: true } } },
  });
}

export async function getRepo(userId: string, repoId: string) {
  return prisma.repo.findFirst({
    where: { id: repoId, userId },
    include: { _count: { select: { logs: true, notes: true, workItems: true } } },
  });
}

export async function createRepo(
  userId: string,
  input: z.infer<typeof createRepoSchema>
) {
  const repo = await prisma.repo.create({
    data: {
      userId,
      name: input.name,
      description: input.description || null,
      url: input.url || null,
    },
  });
  await syncRepo({ id: repo.id, userId, name: repo.name });
  return repo;
}

export async function deleteRepo(userId: string, repoId: string): Promise<boolean> {
  const deleted = await prisma.repo.deleteMany({ where: { id: repoId, userId } });
  if (deleted.count === 0) return false;
  await removeGraphNode("Repo", repoId, userId);
  return true;
}
