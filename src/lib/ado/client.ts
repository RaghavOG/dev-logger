import { env } from "@/lib/env";
import { getProviderTokens } from "@/server/services/sync/token";
import type { WorkItemStatus, WorkItemType } from "@/generated/prisma/enums";

export const ADO_API_VERSION = "7.1";

export interface AdoAuth {
  token: string;
  org: string;
  auth: "bearer" | "pat";
}

export interface AdoWorkItemFields {
  "System.Title": string;
  "System.WorkItemType": string;
  "System.State": string;
  "System.Description"?: string;
  "System.TeamProject": string;
  "System.IterationPath"?: string;
  "System.AreaPath"?: string;
  "Microsoft.VSTS.Common.Priority"?: number;
  "System.Tags"?: string;
  "Microsoft.VSTS.TCM.ReproSteps"?: string;
  "Microsoft.VSTS.Common.AcceptanceCriteria"?: string;
  "Microsoft.VSTS.Common.Severity"?: string;
  "System.AssignedTo"?: { displayName?: string; uniqueName?: string } | string;
  "System.CreatedBy"?: { displayName?: string; uniqueName?: string } | string;
  "Custom.DevOwner"?: string;
  "Custom.QAOwner"?: string;
  "System.BoardColumn"?: string;
}

export interface AdoWorkItemRelation {
  rel: string;
  url: string;
  attributes?: { name?: string; comment?: string };
}

export interface AdoWorkItem {
  id: number;
  fields: AdoWorkItemFields;
  relations?: AdoWorkItemRelation[];
}

export interface AdoComment {
  id: number;
  text: string;
  createdBy: { displayName: string };
  createdDate: string;
}

export interface AdoPullRequest {
  pullRequestId: number;
  title: string;
  description?: string;
  status: "active" | "completed" | "abandoned";
  createdBy: { displayName: string };
  creationDate: string;
  sourceRefName: string;
  targetRefName: string;
  repository: { id: string; name: string };
  url: string;
}

export const ADO_WORK_ITEM_FIELDS = [
  "System.Title",
  "System.WorkItemType",
  "System.State",
  "System.Description",
  "System.TeamProject",
  "System.IterationPath",
  "System.AreaPath",
  "Microsoft.VSTS.Common.Priority",
  "System.Tags",
  "Microsoft.VSTS.TCM.ReproSteps",
  "Microsoft.VSTS.Common.AcceptanceCriteria",
  "Microsoft.VSTS.Common.Severity",
  "System.AssignedTo",
  "System.CreatedBy",
  "Custom.DevOwner",
  "Custom.QAOwner",
  "System.BoardColumn",
] as const;

/** Resolve Azure DevOps credentials: OAuth token preferred, PAT fallback. */
export async function getAdoAuth(userId: string): Promise<AdoAuth | null> {
  if (!env.AZURE_DEVOPS_ORG) return null;

  const tokens = await getProviderTokens(userId);
  const entra = tokens.find((t) => t.provider === "microsoft-entra-id");
  if (entra) {
    return {
      token: entra.accessToken,
      org: env.AZURE_DEVOPS_ORG,
      auth: "bearer",
    };
  }

  if (env.AZURE_DEVOPS_PAT) {
    return {
      token: env.AZURE_DEVOPS_PAT,
      org: env.AZURE_DEVOPS_ORG,
      auth: "pat",
    };
  }

  return null;
}

export async function adoFetch<T>(
  auth: AdoAuth,
  path: string,
  init?: RequestInit
): Promise<T> {
  const authorization =
    auth.auth === "pat"
      ? `Basic ${Buffer.from(`:${auth.token}`).toString("base64")}`
      : `Bearer ${auth.token}`;

  const response = await fetch(`https://dev.azure.com/${auth.org}${path}`, {
    ...init,
    headers: {
      Authorization: authorization,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Azure DevOps API ${path} failed (${response.status})${body ? `: ${body.slice(0, 200)}` : ""}`
    );
  }

  return response.json() as Promise<T>;
}

/** Fetch discussion thread comments for a specific work item. */
export async function fetchAdoComments(
  auth: AdoAuth,
  project: string,
  workItemId: number
): Promise<AdoComment[]> {
  try {
    const res = await adoFetch<{ comments?: AdoComment[] }>(
      auth,
      `/${encodeURIComponent(project)}/_apis/wit/workitems/${workItemId}/comments?api-version=${ADO_API_VERSION}&$top=20`
    );
    return res.comments ?? [];
  } catch {
    return [];
  }
}

/** Fetch active/recent Pull Requests for a repository or project. */
export async function fetchAdoPullRequests(
  auth: AdoAuth,
  project: string,
  repoId?: string
): Promise<AdoPullRequest[]> {
  try {
    const path = repoId
      ? `/${encodeURIComponent(project)}/_apis/git/repositories/${encodeURIComponent(repoId)}/pullrequests?api-version=${ADO_API_VERSION}&searchCriteria.status=all&$top=20`
      : `/${encodeURIComponent(project)}/_apis/git/pullrequests?api-version=${ADO_API_VERSION}&searchCriteria.status=all&$top=20`;
    const res = await adoFetch<{ value?: AdoPullRequest[] }>(auth, path);
    return res.value ?? [];
  } catch {
    return [];
  }
}

export function extractDisplayName(field?: { displayName?: string; uniqueName?: string } | string | null): string | null {
  if (!field) return null;
  if (typeof field === "string") return field.trim();
  return field.displayName || field.uniqueName || null;
}

export function mapAdoType(adoType: string): WorkItemType {
  const t = adoType.toLowerCase();
  if (t === "bug") return "BUG";
  if (["user story", "product backlog item", "feature", "epic"].includes(t))
    return "STORY";
  return "TASK";
}

export function mapAdoStatus(state: string): WorkItemStatus {
  const s = state.toLowerCase();
  if (["active", "doing", "in progress", "committed"].includes(s))
    return "IN_PROGRESS";
  if (["resolved", "closed", "done", "completed", "removed"].includes(s))
    return "DONE";
  return "OPEN";
}

/** Parse ADO work item id from `#12345`, bare number, or dev.azure.com URL. */
export function parseAdoWorkItemId(input: string): number | null {
  const trimmed = input.trim();
  const hashMatch = trimmed.match(/^#?(\d{1,9})$/);
  if (hashMatch) return Number(hashMatch[1]);

  const urlMatch = trimmed.match(
    /dev\.azure\.com\/[^/]+\/[^/]+\/_workitems\/edit\/(\d+)/i
  );
  if (urlMatch) return Number(urlMatch[1]);

  const boardsMatch = trimmed.match(/_workitems\/edit\/(\d+)/i);
  if (boardsMatch) return Number(boardsMatch[1]);

  return null;
}

export function adoWorkItemUrl(org: string, project: string, id: number): string {
  return `https://dev.azure.com/${org}/${encodeURIComponent(project)}/_workitems/edit/${id}`;
}

export function parseAdoTags(tags?: string): string[] {
  if (!tags?.trim()) return [];
  return tags
    .split(";")
    .map((t) => t.trim())
    .filter(Boolean);
}
