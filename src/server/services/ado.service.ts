import { prisma } from "@/lib/prisma";
import { fetchAdoPullRequests, getAdoAuth, parseAdoWorkItemId } from "@/lib/ado/client";
import { env } from "@/lib/env";
import { fetchAndUpsertAdoWorkItem } from "@/server/services/sync/azure-devops";
import type { WorkItemStatus, WorkItemType } from "@/generated/prisma/enums";

export interface AdoStatus {
  configured: boolean;
  org: string | null;
  authMethod: "oauth" | "pat" | null;
  totals: {
    workItems: number;
    open: number;
    inProgress: number;
    done: number;
    projects: number;
  };
  projects: string[];
  iterations: string[];
  currentIteration: string | null;
  activeItems: number;
}

export async function getAdoStatus(userId: string): Promise<AdoStatus> {
  const configured = Boolean(env.AZURE_DEVOPS_ORG);
  const auth = await getAdoAuth(userId);

  const [counts, projectRows, activeItems, iterationRows] = await Promise.all([
    prisma.workItem.groupBy({
      by: ["status"],
      where: { userId, source: "AZURE_DEVOPS" },
      _count: { _all: true },
    }),
    prisma.workItem.findMany({
      where: { userId, source: "AZURE_DEVOPS", projectName: { not: null } },
      select: { projectName: true },
      distinct: ["projectName"],
      orderBy: { projectName: "asc" },
    }),
    prisma.workItem.count({
      where: {
        userId,
        source: "AZURE_DEVOPS",
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
    }),
    prisma.workItem.findMany({
      where: {
        userId,
        source: "AZURE_DEVOPS",
        status: { in: ["OPEN", "IN_PROGRESS"] },
        iterationPath: { not: null },
      },
      select: { iterationPath: true },
    }),
  ]);

  const byStatus = Object.fromEntries(
    counts.map((c) => [c.status, c._count._all])
  ) as Record<WorkItemStatus, number | undefined>;

  const iterationCounts = new Map<string, number>();
  for (const row of iterationRows) {
    if (!row.iterationPath) continue;
    iterationCounts.set(
      row.iterationPath,
      (iterationCounts.get(row.iterationPath) ?? 0) + 1
    );
  }
  const iterations = [...iterationCounts.keys()].sort();
  const currentIteration =
    [...iterationCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ??
    null;

  return {
    configured,
    org: env.AZURE_DEVOPS_ORG ?? null,
    authMethod: auth?.auth === "pat" ? "pat" : auth ? "oauth" : null,
    totals: {
      workItems: counts.reduce((n, c) => n + c._count._all, 0),
      open: byStatus.OPEN ?? 0,
      inProgress: byStatus.IN_PROGRESS ?? 0,
      done: byStatus.DONE ?? 0,
      projects: projectRows.length,
    },
    projects: projectRows
      .map((p) => p.projectName)
      .filter((p): p is string => Boolean(p)),
    iterations,
    currentIteration,
    activeItems,
  };
}

export async function lookupAdoWorkItem(userId: string, rawId: string) {
  const auth = await getAdoAuth(userId);
  if (!auth) {
    throw new Error(
      "Azure DevOps not configured. Set AZURE_DEVOPS_ORG and sign in with Microsoft or set AZURE_DEVOPS_PAT."
    );
  }

  const id = parseAdoWorkItemId(rawId);
  if (!id) {
    throw new Error("Invalid work item id. Use #12345 or paste the ADO URL.");
  }

  const local = await prisma.workItem.findFirst({
    where: { userId, source: "AZURE_DEVOPS", externalRef: String(id) },
    include: { repo: { select: { id: true, name: true } } },
    omit: { embedding: true },
  });
  if (local) return local;

  const item = await fetchAndUpsertAdoWorkItem(auth, userId, id);
  return prisma.workItem.findFirstOrThrow({
    where: { id: item.id, userId },
    include: { repo: { select: { id: true, name: true } } },
    omit: { embedding: true },
  });
}

export interface AdoWorkItemFilters {
  projectName?: string;
  status?: WorkItemStatus;
  type?: WorkItemType;
  activeOnly?: boolean;
  iterationPath?: string;
  severity?: string;
}

export async function listAdoWorkItems(
  userId: string,
  filters: AdoWorkItemFilters = {}
) {
  return prisma.workItem.findMany({
    where: {
      userId,
      source: "AZURE_DEVOPS",
      ...(filters.projectName ? { projectName: filters.projectName } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.severity ? { severity: filters.severity } : {}),
      ...(filters.iterationPath
        ? { iterationPath: filters.iterationPath }
        : {}),
      ...(filters.activeOnly
        ? { status: { in: ["OPEN", "IN_PROGRESS"] } }
        : {}),
    },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    include: { repo: { select: { id: true, name: true } } },
    omit: { embedding: true },
  });
}

/** Retrieve live pull requests from Azure DevOps projects or repositories. */
export async function getAdoPullRequests(userId: string, projectName?: string, repoId?: string) {
  const auth = await getAdoAuth(userId);
  if (!auth) return [];

  let targetProject = projectName;
  if (!targetProject) {
    const firstAdoRepo = await prisma.repo.findFirst({
      where: { userId, source: "AZURE_DEVOPS" },
      select: { name: true },
    });
    if (firstAdoRepo?.name) {
      targetProject = firstAdoRepo.name.includes("/")
        ? firstAdoRepo.name.split("/")[0]
        : firstAdoRepo.name;
    }
  }
  if (!targetProject) return [];

  const prs = await fetchAdoPullRequests(auth, targetProject, repoId);
  return prs.map((pr) => ({
    id: pr.pullRequestId,
    title: pr.title,
    description: pr.description || null,
    status: pr.status,
    author: pr.createdBy?.displayName || "Unknown",
    sourceBranch: pr.sourceRefName.replace("refs/heads/", ""),
    targetBranch: pr.targetRefName.replace("refs/heads/", ""),
    repoName: pr.repository?.name || targetProject,
    url: pr.url,
    createdAt: pr.creationDate,
  }));
}
