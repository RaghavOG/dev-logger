import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { chatCompletion } from "@/lib/ai/client";
import { assertRepoOwnedByUser } from "@/server/ownership";
import { searchKnowledge } from "@/server/services/search.service";
import { queryBlastRadius } from "@/server/services/code-graph.service";
import { syncWorkItem } from "@/server/services/graph.service";
import { assertUserWithinQuota, recordLlmUsage } from "@/server/services/quota.service";

export const refineRequestSchema = z.object({
  stage: z.enum(["questions", "prd", "backlog", "publish"]),
  idea: z.string().trim().min(1).max(3000),
  repoId: z.string().optional(),
  answers: z.string().trim().max(5000).optional(),
  prd: z.string().trim().max(20000).optional(),
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(300),
        type: z.enum(["STORY", "TASK", "BUG"]).default("STORY"),
        description: z.string().max(5000).optional(),
        acceptanceCriteria: z.string().max(5000).optional(),
      })
    )
    .optional(),
});

export type RefineInput = z.infer<typeof refineRequestSchema>;

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    const cleaned = raw.replace(/```json\s*|\s*```/g, "").trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

export async function runRefineWorkflow(userId: string, input: RefineInput) {
  await assertRepoOwnedByUser(userId, input.repoId);

  if (input.stage === "publish") {
    const items = input.items ?? [];
    const created = [];
    for (const item of items) {
      const row = await prisma.workItem.create({
        data: {
          userId,
          repoId: input.repoId || null,
          title: item.title,
          type: item.type,
          status: "OPEN",
          source: "MANUAL",
          description: item.description ?? null,
          acceptanceCriteria: item.acceptanceCriteria ?? null,
        },
      });
      await syncWorkItem({
        id: row.id,
        userId,
        repoId: row.repoId,
        title: row.title,
        type: row.type,
        status: row.status,
      });
      created.push(row);
    }
    return { stage: "publish", createdCount: created.length, items: created };
  }

  await assertUserWithinQuota(userId);

  const [hits, blastRadius] = await Promise.all([
    searchKnowledge(userId, { q: input.idea, repoId: input.repoId, limit: 8 }),
    queryBlastRadius({ userId, target: input.idea, repoId: input.repoId }),
  ]);

  const contextBlock = hits
    .map((h) => `- [${h.kind}${h.repoName ? ` · ${h.repoName}` : ""}] ${h.title}: ${h.snippet}`)
    .join("\n");

  const start = Date.now();

  if (input.stage === "questions") {
    const res = await chatCompletion(
      [
        {
          role: "system",
          content:
            'You are a principal product & engineering architect. Given a feature idea and existing repo context, return JSON ONLY: {"questions": ["q1", "q2", "q3", "q4"]} with 3-5 sharp clarifying questions covering scope, edge cases, and data/auth impact.',
        },
        {
          role: "user",
          content: `Idea: ${input.idea}\n\nExisting Context:\n${contextBlock || "None"}`,
        },
      ],
      { temperature: 0.3 }
    );
    await recordLlmUsage(userId, {
      model: res.model,
      endpoint: "REFINE_QUESTIONS",
      promptTokens: res.promptTokens,
      completionTokens: res.completionTokens,
      totalTokens: res.totalTokens,
      latencyMs: Date.now() - start,
      status: "SUCCESS",
    });
    const parsed = parseJsonSafe<{ questions?: string[] }>(res.content, {
      questions: [
        "Who are the primary users and what permissions/roles are required?",
        "Which existing repositories or APIs need to be modified?",
        "What are the acceptance criteria and failure-mode expectations?",
      ],
    });
    return {
      stage: "questions",
      questions: parsed.questions ?? [],
      blastRadius,
    };
  }

  if (input.stage === "prd") {
    const res = await chatCompletion(
      [
        {
          role: "system",
          content:
            "Write a concise, production-ready Engineering PRD in Markdown with sections: Problem Statement, Goals & Non-Goals, Proposed Architecture, Blast Radius & Dependencies, and Acceptance Criteria.",
        },
        {
          role: "user",
          content: `Idea: ${input.idea}\n\nClarifications:\n${input.answers || "None provided"}\n\nExisting Context:\n${contextBlock || "None"}\n\nBlast Radius Files: ${blastRadius.impactedFiles.map((f) => f.path).join(", ") || "None indexed"}`,
        },
      ],
      { temperature: 0.3 }
    );
    await recordLlmUsage(userId, {
      model: res.model,
      endpoint: "REFINE_PRD",
      promptTokens: res.promptTokens,
      completionTokens: res.completionTokens,
      totalTokens: res.totalTokens,
      latencyMs: Date.now() - start,
      status: "SUCCESS",
    });
    return {
      stage: "prd",
      prd: res.content,
      blastRadius,
    };
  }

  // stage === "backlog"
  const res = await chatCompletion(
    [
      {
        role: "system",
        content:
          'Convert the PRD into actionable backlog items. Return JSON ONLY: {"items": [{"title": "...", "type": "STORY"|"TASK"|"BUG", "description": "...", "acceptanceCriteria": "..."}]}. Create 3 to 6 concrete items.',
      },
      {
        role: "user",
        content: `Idea: ${input.idea}\n\nPRD:\n${input.prd || input.answers || input.idea}`,
      },
    ],
    { temperature: 0.2 }
  );
  await recordLlmUsage(userId, {
    model: res.model,
    endpoint: "REFINE_BACKLOG",
    promptTokens: res.promptTokens,
    completionTokens: res.completionTokens,
    totalTokens: res.totalTokens,
    latencyMs: Date.now() - start,
    status: "SUCCESS",
  });
  const parsed = parseJsonSafe<{
    items?: Array<{
      title: string;
      type: "STORY" | "TASK" | "BUG";
      description?: string;
      acceptanceCriteria?: string;
    }>;
  }>(res.content, { items: [] });

  return {
    stage: "backlog",
    items: parsed.items ?? [],
    blastRadius,
  };
}
