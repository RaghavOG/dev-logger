import { z } from "zod";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { chatCompletion, embedText } from "@/lib/ai/client";
import { rankBySimilarity } from "@/lib/similarity";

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
        (n) => `${n.title} ${n.content}`,
        NOTE_CONTEXT_LIMIT
      );

  // Imported user stories / bugs carry their full source description,
  // so rank them semantically as well.
  const topWorkItems = hasEmbeddings
    ? rankBySimilarity(
        questionEmbedding,
        workItems,
        (w) => w.embedding,
        WORK_ITEM_CONTEXT_LIMIT
      )
    : keywordFallback(
        input.question,
        workItems,
        (w) => `${w.title} ${w.description ?? ""}`,
        WORK_ITEM_CONTEXT_LIMIT
      );

  const repoNames = new Map(
    (await prisma.repo.findMany({ where: { userId }, select: { id: true, name: true } })).map(
      (r) => [r.id, r.name]
    )
  );

  const logContext = topLogs
    .filter((s) => s.score > 0)
    .map(({ item: l }) => {
      const parts = [
        `[log ${format(l.date, "yyyy-MM-dd")}]`,
        l.repo ? `repo=${l.repo.name}` : null,
        l.workItem ? `workItem="${l.workItem.title}" (${l.workItem.type}/${l.workItem.status})` : null,
        l.tags.length ? `tags=${l.tags.join(",")}` : null,
        `\n${l.content}`,
      ];
      return parts.filter(Boolean).join(" ");
    })
    .join("\n---\n");

  const noteContext = topNotes
    .filter((s) => s.score > 0)
    .map(({ item: n }) =>
      `[note "${n.title}"]${n.repo ? ` repo=${n.repo.name}` : ""}\n${n.content.slice(0, 1500)}`
    )
    .join("\n---\n");

  const workItemContext = workItems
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

  const completion = await chatCompletion(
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

/** Naive keyword scoring used when no embedding provider is configured. */
function keywordFallback<T>(
  question: string,
  items: T[],
  getText: (item: T) => string,
  limit: number
): { item: T; score: number }[] {
  const terms = question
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
