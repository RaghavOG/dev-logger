import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertRepoOwnedByUser } from "@/server/ownership";
import { embedTextWithQuota } from "@/server/services/quota.service";
import { removeGraphNode, syncNote } from "@/server/services/graph.service";

export const createNoteSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(20000),
  repoId: z.string().optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(10).default([]),
});

export const updateNoteSchema = createNoteSchema.partial();

export async function listNotes(userId: string, repoId?: string) {
  return prisma.note.findMany({
    where: { userId, ...(repoId ? { repoId } : {}) },
    orderBy: { updatedAt: "desc" },
    include: { repo: { select: { id: true, name: true } } },
    omit: { embedding: true },
  });
}

export async function createNote(
  userId: string,
  input: z.infer<typeof createNoteSchema>
) {
  await assertRepoOwnedByUser(userId, input.repoId);
  const embedding = await embedTextWithQuota(
    userId,
    `${input.title}\n\n${input.content}`,
    "EMBEDDING_NOTE"
  );

  const note = await prisma.note.create({
    data: {
      userId,
      title: input.title,
      content: input.content,
      repoId: input.repoId || null,
      tags: input.tags.map((t) => t.toLowerCase()),
      embedding,
    },
    include: { repo: { select: { id: true, name: true } } },
    omit: { embedding: true },
  });

  await syncNote({
    id: note.id,
    userId,
    repoId: note.repoId,
    title: note.title,
    tags: note.tags,
  });

  return note;
}

export async function updateNote(
  userId: string,
  id: string,
  input: z.infer<typeof updateNoteSchema>
) {
  const existing = await prisma.note.findFirst({ where: { id, userId } });
  if (!existing) return null;

  await assertRepoOwnedByUser(userId, input.repoId);

  const title = input.title ?? existing.title;
  const content = input.content ?? existing.content;
  const contentChanged = title !== existing.title || content !== existing.content;

  let nextEmbedding: number[] | undefined;
  if (contentChanged) {
    const embedded = await embedTextWithQuota(
      userId,
      `${title}\n\n${content}`,
      "EMBEDDING_NOTE"
    );
    if (embedded.length > 0) {
      nextEmbedding = embedded;
    }
  }

  const note = await prisma.note.update({
    where: { id },
    data: {
      title,
      content,
      ...(input.repoId !== undefined ? { repoId: input.repoId || null } : {}),
      ...(input.tags !== undefined
        ? { tags: input.tags.map((t) => t.toLowerCase()) }
        : {}),
      ...(nextEmbedding !== undefined ? { embedding: nextEmbedding } : {}),
    },
    include: { repo: { select: { id: true, name: true } } },
    omit: { embedding: true },
  });

  await syncNote({
    id: note.id,
    userId,
    repoId: note.repoId,
    title: note.title,
    tags: note.tags,
  });

  return note;
}

export async function deleteNote(userId: string, id: string): Promise<boolean> {
  const deleted = await prisma.note.deleteMany({ where: { id, userId } });
  if (deleted.count === 0) return false;
  await removeGraphNode("Note", id, userId);
  return true;
}
