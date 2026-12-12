import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { embedTextWithQuota } from "@/server/services/quota.service";
import { rankBySimilarity } from "@/lib/similarity";

export const searchSchema = z.object({
  q: z.string().trim().min(1).max(500),
  repoId: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).default(20),
});

export interface SearchHit {
  kind: "log" | "note" | "workItem";
  id: string;
  title: string;
  snippet: string;
  date?: string;
  repoName?: string;
  score: number;
}

export async function searchKnowledge(
  userId: string,
  input: z.infer<typeof searchSchema>
): Promise<SearchHit[]> {
  const repoFilter = input.repoId ? { repoId: input.repoId } : {};

  const [logs, notes, workItems, queryEmbedding] = await Promise.all([
    prisma.logEntry.findMany({
      where: { userId, ...repoFilter },
      orderBy: { date: "desc" },
      take: 300,
      include: { repo: { select: { name: true } } },
    }),
    prisma.note.findMany({
      where: { userId, ...repoFilter },
      take: 100,
      include: { repo: { select: { name: true } } },
    }),
    prisma.workItem.findMany({
      where: { userId, ...repoFilter },
      take: 100,
      include: { repo: { select: { name: true } } },
    }),
    embedTextWithQuota(userId, input.q, "EMBEDDING_SEARCH"),
  ]);

  const limit = input.limit;
  const hasEmbeddings = queryEmbedding.length > 0;

  const logHits = (
    hasEmbeddings
      ? rankBySimilarity(queryEmbedding, logs, (l) => l.embedding, limit)
      : keywordRank(input.q, logs, (l) => l.content, limit)
  )
    .filter((s) => s.score > 0)
    .map(({ item: l, score }) => ({
      kind: "log" as const,
      id: l.id,
      title: l.content.slice(0, 80),
      snippet: l.content.slice(0, 200),
      date: l.date.toISOString().slice(0, 10),
      repoName: l.repo?.name,
      score,
    }));

  const noteHits = (
    hasEmbeddings
      ? rankBySimilarity(
          queryEmbedding,
          notes,
          (n) => n.embedding,
          Math.ceil(limit / 2)
        )
      : keywordRank(input.q, notes, (n) => `${n.title} ${n.content}`, Math.ceil(limit / 2))
  )
    .filter((s) => s.score > 0)
    .map(({ item: n, score }) => ({
      kind: "note" as const,
      id: n.id,
      title: n.title,
      snippet: n.content.slice(0, 200),
      repoName: n.repo?.name,
      score,
    }));

  const itemHits = (
    hasEmbeddings
      ? rankBySimilarity(
          queryEmbedding,
          workItems,
          (w) => w.embedding,
          Math.ceil(limit / 2)
        )
      : keywordRank(
          input.q,
          workItems,
          (w) => `${w.title} ${w.description ?? ""}`,
          Math.ceil(limit / 2)
        )
  )
    .filter((s) => s.score > 0)
    .map(({ item: w, score }) => ({
      kind: "workItem" as const,
      id: w.id,
      title: w.title,
      snippet: (w.description ?? w.title).slice(0, 200),
      repoName: w.repo?.name,
      score,
    }));

  return [...logHits, ...noteHits, ...itemHits]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

function keywordRank<T>(
  query: string,
  items: T[],
  getText: (item: T) => string,
  limit: number
): { item: T; score: number }[] {
  const terms = query
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 2);
  return items
    .map((item) => {
      const text = getText(item).toLowerCase();
      const score = terms.reduce((acc, t) => acc + (text.includes(t) ? 1 : 0), 0);
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
