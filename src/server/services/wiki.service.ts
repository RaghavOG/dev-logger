import { prisma } from "@/lib/prisma";
import { chatCompletion } from "@/lib/ai/client";
import { formatUtcDate } from "@/lib/date";
import { assertRepoOwnedByUser } from "@/server/ownership";
import { assertUserWithinQuota, recordLlmUsage } from "@/server/services/quota.service";

export async function listRepoDocuments(userId: string, repoId: string) {
  await assertRepoOwnedByUser(userId, repoId);
  return prisma.repoDocument.findMany({
    where: { repoId },
    orderBy: { updatedAt: "desc" },
  });
}

export async function generateRepoDocument(options: {
  userId: string;
  repoId: string;
  kind: "WIKI" | "FLOW";
  topic?: string;
}) {
  const { userId, repoId, kind, topic } = options;
  await assertRepoOwnedByUser(userId, repoId);
  await assertUserWithinQuota(userId);

  const [repo, logs, notes, workItems, syncedFiles] = await Promise.all([
    prisma.repo.findUniqueOrThrow({ where: { id: repoId } }),
    prisma.logEntry.findMany({
      where: { userId, repoId },
      orderBy: { date: "desc" },
      take: 40,
      omit: { embedding: true },
    }),
    prisma.note.findMany({
      where: { userId, repoId },
      orderBy: { updatedAt: "desc" },
      take: 20,
      omit: { embedding: true },
    }),
    prisma.workItem.findMany({
      where: { userId, repoId },
      orderBy: { updatedAt: "desc" },
      take: 30,
      omit: { embedding: true },
    }),
    prisma.syncedFile.findMany({
      where: { repoId },
      orderBy: { path: "asc" },
      take: 100,
    }),
  ]);

  const context = [
    `Repository: ${repo.name}`,
    repo.description ? `Description: ${repo.description}` : "",
    syncedFiles.length > 0
      ? `Tracked Files (${syncedFiles.length}):\n${syncedFiles.map((f) => `- ${f.path}${f.language ? ` (${f.language})` : ""}`).join("\n")}`
      : "",
    notes.length > 0
      ? `Notes:\n${notes.map((n) => `### ${n.title}\n${n.content.slice(0, 600)}`).join("\n\n")}`
      : "",
    workItems.length > 0
      ? `Work Items:\n${workItems.map((w) => `- [${w.type}/${w.status}] ${w.externalRef ? `#${w.externalRef} ` : ""}${w.title}`).join("\n")}`
      : "",
    logs.length > 0
      ? `Recent Work Logs:\n${logs.map((l) => `- [${formatUtcDate(l.date)}] ${l.content.slice(0, 240)}`).join("\n")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const systemPrompt =
    kind === "FLOW"
      ? "You are a principal software architect. Generate a crisp FLOW.md architecture document in Markdown with a Mermaid `sequenceDiagram` (or `flowchart TD`), component responsibilities, data flow steps, and failure/edge-case notes based on the provided repository context."
      : "You are a senior engineering documentation writer. Generate a comprehensive Repository Wiki page in Markdown with: 1) Overview, 2) Key Modules & Files, 3) Architecture Diagram (Mermaid `flowchart TD`), 4) Recent Engineering Activity & Decisions, and 5) Active Work Items / Known Issues.";

  const userPrompt = topic
    ? `Topic focus: ${topic}\n\n${context}`
    : context;

  const start = Date.now();
  const res = await chatCompletion(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    { temperature: 0.3 }
  );

  await recordLlmUsage(userId, {
    model: res.model,
    endpoint: kind === "FLOW" ? "FLOW_GENERATION" : "WIKI_GENERATION",
    promptTokens: res.promptTokens,
    completionTokens: res.completionTokens,
    totalTokens: res.totalTokens,
    latencyMs: Date.now() - start,
    status: "SUCCESS",
  });

  const safeRepoName = repo.name.replace(/[^a-zA-Z0-9_-]+/g, "-");
  const title =
    kind === "FLOW"
      ? `FLOW-${safeRepoName}.md`
      : `${repo.name} — Engineering Wiki`;

  return prisma.repoDocument.create({
    data: {
      repoId,
      kind,
      title,
      content: res.content,
    },
  });
}
