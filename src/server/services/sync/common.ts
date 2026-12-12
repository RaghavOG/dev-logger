import { prisma } from "@/lib/prisma";
import { embedTextWithQuota } from "@/server/services/quota.service";
import { syncRepo, syncWorkItem } from "@/server/services/graph.service";
import type {
  ItemSource,
  WorkItemStatus,
  WorkItemType,
} from "@/generated/prisma/enums";

export interface SyncedRepoInput {
  userId: string;
  source: ItemSource;
  externalId: string;
  name: string;
  description?: string | null;
  url?: string | null;
}

export interface SyncedWorkItemInput {
  userId: string;
  source: ItemSource;
  externalRef: string;
  title: string;
  description?: string | null;
  url?: string | null;
  type: WorkItemType;
  status: WorkItemStatus;
  repoId?: string | null;
  projectName?: string | null;
  adoState?: string | null;
  adoType?: string | null;
  iterationPath?: string | null;
  areaPath?: string | null;
  priority?: number | null;
  adoTags?: string[];
  reproSteps?: string | null;
  acceptanceCriteria?: string | null;
  severity?: string | null;
  assignedTo?: string | null;
  createdBy?: string | null;
  devOwner?: string | null;
  qaOwner?: string | null;
  parentId?: string | null;
  boardColumn?: string | null;
  commentsJson?: any;
}

/** Idempotent upsert of an imported repo, mirrored into the knowledge graph. */
export async function upsertSyncedRepo(input: SyncedRepoInput) {
  const existing = await prisma.repo.findFirst({
    where: {
      userId: input.userId,
      OR: [
        { source: input.source, externalId: input.externalId },
        { name: input.name },
      ],
    },
  });

  const repo = existing
    ? await prisma.repo.update({
        where: { id: existing.id },
        data: {
          name: input.name,
          description: input.description ?? existing.description,
          url: input.url ?? existing.url,
          source: input.source,
          externalId: input.externalId,
        },
      })
    : await prisma.repo.create({
        data: {
          userId: input.userId,
          name: input.name,
          description: input.description ?? null,
          url: input.url ?? null,
          source: input.source,
          externalId: input.externalId,
        },
      });

  await syncRepo({ id: repo.id, userId: input.userId, name: repo.name });
  return repo;
}

/**
 * Idempotent upsert of an imported work item (user story / bug / task).
 * The comprehensive context (Title + Description + Acceptance Criteria + Repro Steps + Comments)
 * is embedded for 1536-dim semantic search into PostgreSQL pgvector & Neo4j.
 */
export async function upsertSyncedWorkItem(input: SyncedWorkItemInput) {
  const existing = await prisma.workItem.findUnique({
    where: {
      userId_source_externalRef: {
        userId: input.userId,
        source: input.source,
        externalRef: input.externalRef,
      },
    },
  });

  const contentChanged =
    !existing ||
    existing.title !== input.title ||
    (existing.description ?? "") !== (input.description ?? "") ||
    (existing.acceptanceCriteria ?? "") !== (input.acceptanceCriteria ?? "") ||
    (existing.reproSteps ?? "") !== (input.reproSteps ?? "");

  const richTextToEmbed = [
    input.title,
    input.description ? `Description:\n${input.description}` : "",
    input.acceptanceCriteria ? `Acceptance Criteria:\n${input.acceptanceCriteria}` : "",
    input.reproSteps ? `Repro Steps:\n${input.reproSteps}` : "",
    input.severity ? `Severity: ${input.severity}` : "",
    input.assignedTo ? `Assigned To: ${input.assignedTo}` : "",
    input.commentsJson && Array.isArray(input.commentsJson) && input.commentsJson.length > 0
      ? `Comments:\n${input.commentsJson.map((c: any) => `[${c.author}]: ${c.text}`).join("\n")}`
      : "",
  ].filter(Boolean).join("\n\n");

  let embedding: number[] | undefined;
  if (contentChanged) {
    const embedded = await embedTextWithQuota(
      input.userId,
      richTextToEmbed,
      "EMBEDDING_SYNC"
    );
    if (embedded.length > 0) {
      embedding = embedded;
    }
  }

  const data = {
    title: input.title,
    description: input.description ?? null,
    url: input.url ?? null,
    type: input.type,
    status: input.status,
    repoId: input.repoId ?? existing?.repoId ?? null,
    projectName: input.projectName ?? existing?.projectName ?? null,
    adoState: input.adoState ?? existing?.adoState ?? null,
    adoType: input.adoType ?? existing?.adoType ?? null,
    iterationPath: input.iterationPath ?? existing?.iterationPath ?? null,
    areaPath: input.areaPath ?? existing?.areaPath ?? null,
    priority: input.priority ?? existing?.priority ?? null,
    adoTags: input.adoTags ?? existing?.adoTags ?? [],
    reproSteps: input.reproSteps ?? existing?.reproSteps ?? null,
    acceptanceCriteria: input.acceptanceCriteria ?? existing?.acceptanceCriteria ?? null,
    severity: input.severity ?? existing?.severity ?? null,
    assignedTo: input.assignedTo ?? existing?.assignedTo ?? null,
    createdBy: input.createdBy ?? existing?.createdBy ?? null,
    devOwner: input.devOwner ?? existing?.devOwner ?? null,
    qaOwner: input.qaOwner ?? existing?.qaOwner ?? null,
    parentId: input.parentId ?? existing?.parentId ?? null,
    boardColumn: input.boardColumn ?? existing?.boardColumn ?? null,
    commentsJson: input.commentsJson ?? existing?.commentsJson ?? undefined,
    ...(embedding !== undefined ? { embedding } : {}),
  };

  const item = await prisma.workItem.upsert({
    where: {
      userId_source_externalRef: {
        userId: input.userId,
        source: input.source,
        externalRef: input.externalRef,
      },
    },
    update: data,
    create: {
      ...data,
      userId: input.userId,
      source: input.source,
      externalRef: input.externalRef,
    },
  });

  await syncWorkItem({
    id: item.id,
    userId: input.userId,
    repoId: item.repoId,
    title: item.title,
    type: item.type,
    status: item.status,
  });

  return item;
}

/** Strip HTML tags (ADO descriptions are HTML) down to readable text. */
export function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
