import { chatCompletion } from "@/lib/ai/client";
import { searchKnowledge, type SearchHit } from "@/server/services/search.service";
import { assertUserWithinQuota, recordLlmUsage } from "@/server/services/quota.service";

export interface AgenticProgressEvent {
  stage: "planning" | "searching" | "evaluating" | "composing" | "done";
  message: string;
  queries?: string[];
  hitCount?: number;
}

export interface CitedSource {
  index: number;
  kind: "log" | "note" | "workItem";
  id: string;
  title: string;
  snippet: string;
  repoName?: string;
  date?: string;
}

export interface AgenticRagResult {
  answer: string;
  sources: CitedSource[];
  model: string;
  modelId: string;
}

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    const cleaned = raw.replace(/```json\s*|\s*```/g, "").trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

/**
 * DocQ-style Agentic RAG loop:
 *   Planner -> Hybrid Search (RRF) -> Evaluator (optional 2nd hop) -> Composer with numbered citations.
 */
export async function runAgenticRag(options: {
  userId: string;
  question: string;
  repoId?: string;
  chatModelId?: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  onProgress?: (ev: AgenticProgressEvent) => void;
}): Promise<AgenticRagResult> {
  const { userId, question, repoId, chatModelId, history = [], onProgress } = options;

  await assertUserWithinQuota(userId);

  // 1. Planner
  onProgress?.({ stage: "planning", message: "Planning hybrid search queries..." });
  let plannedQueries = [question];
  try {
    const start = Date.now();
    const planRes = await chatCompletion(
      [
        {
          role: "system",
          content:
            'You are a search planner for an engineering knowledge base. Return JSON ONLY: {"queries": ["query1", "query2"]} with 1 to 3 concise search queries.',
        },
        { role: "user", content: question },
      ],
      { modelId: chatModelId, temperature: 0.1 }
    );
    await recordLlmUsage(userId, {
      model: planRes.model,
      endpoint: "AGENTIC_PLANNER",
      promptTokens: planRes.promptTokens,
      completionTokens: planRes.completionTokens,
      totalTokens: planRes.totalTokens,
      latencyMs: Date.now() - start,
      status: "SUCCESS",
    });
    const parsed = safeParseJson<{ queries?: string[] }>(planRes.content, {});
    if (Array.isArray(parsed.queries) && parsed.queries.length > 0) {
      plannedQueries = parsed.queries.slice(0, 3).map((q) => String(q).trim()).filter(Boolean);
    }
  } catch {
    plannedQueries = [question];
  }

  // 2. Hybrid Search (RRF)
  onProgress?.({
    stage: "searching",
    message: `Running hybrid RRF search across ${plannedQueries.length} query variation(s)...`,
    queries: plannedQueries,
  });

  const hitMap = new Map<string, SearchHit>();
  const runSearchBatch = async (queries: string[]) => {
    const batches = await Promise.all(
      queries.map((q) => searchKnowledge(userId, { q, repoId, limit: 10 }))
    );
    for (const batch of batches) {
      for (const hit of batch) {
        const key = `${hit.kind}:${hit.id}`;
        const existing = hitMap.get(key);
        if (!existing || hit.score > existing.score) {
          hitMap.set(key, hit);
        }
      }
    }
  };

  await runSearchBatch(plannedQueries);

  // 3. Evaluator (1-hop refinement if hits are sparse)
  onProgress?.({
    stage: "evaluating",
    message: `Evaluating ${hitMap.size} retrieved evidence item(s)...`,
    hitCount: hitMap.size,
  });

  if (hitMap.size < 3) {
    try {
      const start = Date.now();
      const evalRes = await chatCompletion(
        [
          {
            role: "system",
            content:
              'Given the user question and low hit count, suggest 1 broader fallback keyword query as JSON: {"followUp": "..."}',
          },
          { role: "user", content: question },
        ],
        { modelId: chatModelId, temperature: 0.2 }
      );
      await recordLlmUsage(userId, {
        model: evalRes.model,
        endpoint: "AGENTIC_EVALUATOR",
        promptTokens: evalRes.promptTokens,
        completionTokens: evalRes.completionTokens,
        totalTokens: evalRes.totalTokens,
        latencyMs: Date.now() - start,
        status: "SUCCESS",
      });
      const parsed = safeParseJson<{ followUp?: string }>(evalRes.content, {});
      if (parsed.followUp?.trim()) {
        await runSearchBatch([parsed.followUp.trim()]);
      }
    } catch {
      // Proceed with existing hits
    }
  }

  const topHits = Array.from(hitMap.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  const citedSources: CitedSource[] = topHits.map((h, i) => ({
    index: i + 1,
    kind: h.kind,
    id: h.id,
    title: h.title,
    snippet: h.snippet,
    repoName: h.repoName,
    date: h.date,
  }));

  // 4. Composer
  onProgress?.({
    stage: "composing",
    message: `Composing cited answer from ${citedSources.length} source(s)...`,
    hitCount: citedSources.length,
  });

  const evidenceBlock =
    citedSources.length > 0
      ? citedSources
          .map(
            (s) =>
              `[${s.index}] (${s.kind}${s.repoName ? ` · ${s.repoName}` : ""}${s.date ? ` · ${s.date}` : ""}) ${s.title}\n${s.snippet}`
          )
          .join("\n\n")
      : "No matching logs, notes, or work items were found.";

  const composeStart = Date.now();
  const composeRes = await chatCompletion(
    [
      {
        role: "system",
        content:
          "You are DevLogger AI, an enterprise engineering memory assistant. Answer concisely and accurately using ONLY the numbered evidence below. Cite evidence inline using [1], [2], etc. If evidence is missing, say so clearly.",
      },
      ...history.slice(-8),
      {
        role: "user",
        content: `Question: ${question}\n\nEvidence:\n${evidenceBlock}`,
      },
    ],
    { modelId: chatModelId, temperature: 0.3 }
  );

  await recordLlmUsage(userId, {
    model: composeRes.model,
    endpoint: "AGENTIC_COMPOSER",
    promptTokens: composeRes.promptTokens,
    completionTokens: composeRes.completionTokens,
    totalTokens: composeRes.totalTokens,
    latencyMs: Date.now() - composeStart,
    status: "SUCCESS",
  });

  onProgress?.({
    stage: "done",
    message: "Complete",
    hitCount: citedSources.length,
  });

  return {
    answer: composeRes.content,
    sources: citedSources,
    model: composeRes.model,
    modelId: composeRes.modelId,
  };
}
