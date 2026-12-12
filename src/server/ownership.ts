import { prisma } from "@/lib/prisma";
import { NotFoundError } from "@/server/auth-helpers";

/**
 * Verify that repoId (when provided) belongs to userId to prevent cross-tenant IDOR.
 */
export async function assertRepoOwnedByUser(
  userId: string,
  repoId: string | null | undefined
): Promise<void> {
  if (!repoId) return;
  const owned = await prisma.repo.findFirst({
    where: { id: repoId, userId },
    select: { id: true },
  });
  if (!owned) {
    throw new NotFoundError("Repository not found");
  }
}

/**
 * Verify that workItemId (when provided) belongs to userId to prevent cross-tenant IDOR.
 */
export async function assertWorkItemOwnedByUser(
  userId: string,
  workItemId: string | null | undefined
): Promise<void> {
  if (!workItemId) return;
  const owned = await prisma.workItem.findFirst({
    where: { id: workItemId, userId },
    select: { id: true },
  });
  if (!owned) {
    throw new NotFoundError("Work item not found");
  }
}
