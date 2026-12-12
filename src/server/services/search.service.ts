import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { formatUtcDate } from "@/lib/date";
import { embedTextWithQuota } from "@/server/services/quota.service";
import { rankHybridRrf } from "@/lib/similarity";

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
  denseRank?: number;
  lexicalRank?: number;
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
      take: 150,
      include: { repo: { select: { name: true } } },
    }),
    prisma.workItem.findMany({
      where: { userId, ...repoFilter },
      take: 150,
      include: { repo: { select: { name: true } } },
    }),
    embedTextWithQuota(userId, input.q, "EMBEDDING_SEARCH"),
  ]);

  const limit = input.limit;

  const logHits = rankHybridRrf({
    query: input.q,
    queryEmbedding,
    items: logs,
    getEmbedding: (l) => l.embedding,
    getText: (l) => `${l.repo?.name ?? ""} ${l.tags.join(" ")} ${l.content}`,
    limit,
  }).map(({ item: l, score, denseRank, lexicalRank }) => ({
    kind: "log" as const,
    id: l.id,
    title: l.content.slice(0, 80),
    snippet: l.content.slice(0, 200),
    date: formatUtcDate(l.date),
    repoName: l.repo?.name,
    score,
    denseRank,
    lexicalRank,
  }));

  const noteHits = rankHybridRrf({
    query: input.q,
    queryEmbedding,
    items: notes,
    getEmbedding: (n) => n.embedding,
    getText: (n) => `${n.title} ${n.repo?.name ?? ""} ${n.tags.join(" ")} ${n.content}`,
    limit: Math.ceil(limit / 2),
  }).map(({ item: n, score, denseRank, lexicalRank }) => ({
    kind: "note" as const,
    id: n.id,
    title: n.title,
    snippet: n.content.slice(0, 200),
    repoName: n.repo?.name,
    score,
    denseRank,
    lexicalRank,
  }));

  const itemHits = rankHybridRrf({
    query: input.q,
    queryEmbedding,
    items: workItems,
    getEmbedding: (w) => w.embedding,
    getText: (w) =>
      `${w.externalRef ? `#${w.externalRef}` : ""} ${w.title} ${w.description ?? ""} ${w.acceptanceCriteria ?? ""} ${w.repo?.name ?? ""}`,
    limit: Math.ceil(limit / 2),
  }).map(({ item: w, score, denseRank, lexicalRank }) => ({
    kind: "workItem" as const,
    id: w.id,
    title: w.externalRef ? `#${w.externalRef} ${w.title}` : w.title,
    snippet: (w.description ?? w.title).slice(0, 200),
    repoName: w.repo?.name,
    score,
    denseRank,
    lexicalRank,
  }));

  return [...logHits, ...noteHits, ...itemHits]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
