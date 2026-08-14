import { z } from "zod";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { chatCompletion, embedText } from "@/lib/ai/client";
import { rankBySimilarity } from "@/lib/similarity";
import { assertUserWithinQuota, recordLlmUsage } from "@/server/services/quota.service";

export const querySchema = z.object({
  question: z.string().trim().min(1).max(2000),
  repoId: z.string().optional(),
  chatModelId: z.string().optional(),
  embeddingModelId: z.string().optional(),
  /** Prior turns in this conversation (for follow-up questions). */
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .max(20)
    .optional(),
});

export interface QueryResult {
  answer: string;
  sources: QuerySource[];
  model?: string;
  modelId?: string;
}

export interface QuerySource {
  kind: "log" | "note" | "workItem";
  id: string;
  title: string;
  date?: string;
  repoName?: string;
}

const LOG_CONTEXT_LIMIT = 15;
const NOTE_CONTEXT_LIMIT = 6;
const WORK_ITEM_CONTEXT_LIMIT = 8;

/**
 * Answer a natural-language question about the developer's logged work.
 *
 * Retrieval is two-fold (inspired by the dual Cypher + semantic pattern):
 *  1. semantic — embed the question and rank logs/notes by cosine similarity
 *  2. structured — work items and per-repo activity stats from Postgres
 * Both are stitched into the prompt so the LLM can answer questions like
 * "what did I do in repo X last month" or "did I fix a similar bug before".
 */
export async function answerQuestion(
  userId: string,
  input: z.infer<typeof querySchema>
): Promise<QueryResult> {
  // 1. Quota Pre-Check
  await assertUserWithinQuota(userId);

  const startTime = Date.now();
  const repoFilter = input.repoId ? { repoId: input.repoId } : {};

  const [logs, notes, workItems, repoStats, questionEmbedding] =
    await Promise.all([
      prisma.logEntry.findMany({
        where: { userId, ...repoFilter },
        orderBy: { date: "desc" },
        take: 500,
        include: {
          repo: { select: { name: true } },
          workItem: { select: { title: true, type: true, status: true } },
        },
      }),
      prisma.note.findMany({
        where: { userId, ...repoFilter },
        take: 200,
        include: { repo: { select: { name: true } } },
      }),
      prisma.workItem.findMany({
        where: { userId, ...repoFilter },
        orderBy: { updatedAt: "desc" },
        take: 100,
        include: { repo: { select: { name: true } } },
      }),
      prisma.logEntry.groupBy({
        by: ["repoId"],
        where: { userId },
        _count: true,
        _min: { date: true },
        _max: { date: true },
      }),
      embedText(input.question, { modelId: input.embeddingModelId }),
    ]);

  const hasEmbeddings = questionEmbedding.length > 0;

  const topLogs = hasEmbeddings
    ? rankBySimilarity(questionEmbedding, logs, (l) => l.embedding, LOG_CONTEXT_LIMIT)
    : keywordFallback(input.question, logs, (l) => l.content, LOG_CONTEXT_LIMIT);

  const topNotes = hasEmbeddings
    ? rankBySimilarity(questionEmbedding, notes, (n) => n.embedding, NOTE_CONTEXT_LIMIT)
    : keywordFallback(
        input.question,
        notes,
        (n) => `${n.title}\n${n.content}`,
        NOTE_CONTEXT_LIMIT
      );

  const topWorkItems = keywordFallback(
    input.question,
    workItems,
    (w) => `${w.title}\n${w.description ?? ""}\n${w.externalRef ?? ""}`,
    WORK_ITEM_CONTEXT_LIMIT
  );

  const repoNames = new Map<string, string>();
  for (const l of logs) if (l.repo) repoNames.set(l.repoId!, l.repo.name);
  for (const n of notes) if (n.repo) repoNames.set(n.repoId!, n.repo.name);
  for (const w of workItems) if (w.repo) repoNames.set(w.repoId!, w.repo.name);

  const logContext = topLogs
    .filter((s) => s.score > 0)
    .map(
      ({ item: l }) =>
        `- [${format(l.date, "yyyy-MM-dd")}]${l.repo ? ` (${l.repo.name})` : ""}: ${l.content}`
    )
    .join("\n");

  const noteContext = topNotes
    .filter((s) => s.score > 0)
    .map(
      ({ item: n }) =>
        `### ${n.title}${n.repo ? ` (${n.repo.name})` : ""}\n${n.content}`
    )
    .join("\n\n");

  const workItemContext = workItems
    .slice(0, 30)
    .map(
      (w) =>
        `- ${w.type} "${w.title}" [${w.status}]${w.repo ? ` in ${w.repo.name}` : ""}${w.externalRef ? ` (${w.externalRef})` : ""}`
    )
    .join("\n");

  const workItemDetailContext = topWorkItems
    .filter((s) => s.score > 0 && s.item.description)
    .map(
      ({ item: w }) =>
        `[${w.type} "${w.title}" (${w.status})]${w.repo ? ` repo=${w.repo.name}` : ""}\n${w.description!.slice(0, 1200)}`
    )
    .join("\n---\n");

  const statsContext = repoStats
    .map((s) => {
      const name = s.repoId ? (repoNames.get(s.repoId) ?? "unknown") : "(no repo)";
      const fromDate = s._min.date ? format(s._min.date, "yyyy-MM-dd") : "?";
      const toDate = s._max.date ? format(s._max.date, "yyyy-MM-dd") : "?";
      return `- ${name}: ${s._count} log entries between ${fromDate} and ${toDate}`;
    })
    .join("\n");

  const today = format(new Date(), "yyyy-MM-dd");

  const historyMessages =
    input.history?.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    })) ?? [];

  const contextBlock = `## Activity overview
${statsContext || "(none)"}

## Work items (bugs / stories / tasks)
${workItemContext || "(none)"}

## Most relevant work item details
${workItemDetailContext || "(none)"}

## Most relevant log entries
${logContext || "(none)"}

## Most relevant notes
${noteContext || "(none)"}`;

  let completion;
  try {
    completion = await chatCompletion(
      [
        {
          role: "system",
          content: `You are DevLogger, an assistant that answers questions about a developer's own work history using only the provided context (their daily work logs, notes, and work items). Today is ${today}.

Rules:
- Base every claim on the context. If the context does not contain the answer, say so plainly.
- When referencing work, mention the date and repo so the developer can find it.
- Be concise and concrete. Use bullet points for lists of work done.
- If the user asks a follow-up, use the conversation history plus the fresh context below.`,
        },
        ...historyMessages,
        {
          role: "user",
          content: `${contextBlock}

## Question
${input.question}`,
        },
      ],
      { modelId: input.chatModelId }
    );
  } catch (error) {
    const latencyMs = Date.now() - startTime;
    await recordLlmUsage(userId, {
      model: input.chatModelId || "gpt-4o-mini",
      endpoint: "RAG_QUERY",
      latencyMs,
      status: "FAILED",
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }

  const latencyMs = Date.now() - startTime;

  // Record usage metrics and calculate exact cost
  await recordLlmUsage(userId, {
    model: completion.model,
    endpoint: "RAG_QUERY",
    promptTokens: completion.promptTokens,
    completionTokens: completion.completionTokens,
    totalTokens: completion.totalTokens,
    latencyMs,
    status: "SUCCESS",
    metadata: { repoId: input.repoId },
  });

  const sources: QuerySource[] = [
    ...topLogs
      .filter((s) => s.score > 0)
      .map(({ item: l }) => ({
        kind: "log" as const,
        id: l.id,
        title: l.content.slice(0, 80),
        date: format(l.date, "yyyy-MM-dd"),
        repoName: l.repo?.name,
      })),
    ...topNotes
      .filter((s) => s.score > 0)
      .map(({ item: n }) => ({
        kind: "note" as const,
        id: n.id,
        title: n.title,
        repoName: n.repo?.name,
      })),
    ...topWorkItems
      .filter((s) => s.score > 0)
      .map(({ item: w }) => ({
        kind: "workItem" as const,
        id: w.id,
        title: w.title,
        repoName: w.repo?.name,
      })),
  ];

  return {
    answer: completion.content,
    sources,
    model: completion.model,
    modelId: completion.modelId,
  };
}

function keywordFallback<T>(
  query: string,
  items: T[],
  getText: (item: T) => string,
  limit: number
): { item: T; score: number }[] {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 2);

  if (terms.length === 0) {
    return items.slice(0, limit).map((item) => ({ item, score: 0 }));
  }

  const scored = items.map((item) => {
    const text = getText(item).toLowerCase();
    let matches = 0;
    for (const term of terms) {
      if (text.includes(term)) matches++;
    }
    return { item, score: matches / terms.length };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
