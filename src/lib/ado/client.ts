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
}

export interface AdoWorkItem {
  id: number;
  fields: AdoWorkItemFields;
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
