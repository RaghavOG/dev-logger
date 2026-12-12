import { env } from "@/lib/env";
import { getProviderTokens } from "./token";
import { syncGithub } from "./github";
import { syncAzureDevops } from "./azure-devops";

export interface SyncReport {
  provider: string;
  repos: number;
  workItems: number;
  error?: string;
}

/**
 * Pull repos and assigned work items from every available provider.
 * Azure DevOps: OAuth token from sign-in, or AZURE_DEVOPS_PAT fallback.
 */
export async function runSync(userId: string): Promise<SyncReport[]> {
  const tokens = await getProviderTokens(userId);
  const reports: SyncReport[] = [];

  const hasGithub = tokens.some((t) => t.provider === "github");
  const hasEntra = tokens.some((t) => t.provider === "microsoft-entra-id");

  if (!hasGithub && !hasEntra && !env.AZURE_DEVOPS_PAT) {
    return [
      {
        provider: "none",
        repos: 0,
        workItems: 0,
        error:
          "No provider token found. Sign in with GitHub/Microsoft, or set AZURE_DEVOPS_PAT.",
      },
    ];
  }

  for (const { provider, accessToken } of tokens) {
    try {
      if (provider === "github") {
        const result = await syncGithub(userId, accessToken);
        reports.push({ provider: "GitHub", ...result });
      } else if (provider === "microsoft-entra-id") {
        if (!env.AZURE_DEVOPS_ORG) {
          reports.push({
            provider: "Azure DevOps",
            repos: 0,
            workItems: 0,
            error: "Set AZURE_DEVOPS_ORG to enable Azure DevOps import.",
          });
          continue;
        }
        const result = await syncAzureDevops(
          userId,
          accessToken,
          env.AZURE_DEVOPS_ORG,
          "bearer"
        );
        reports.push({ provider: "Azure DevOps (OAuth)", ...result });
      }
    } catch (error) {
      reports.push({
        provider: provider === "github" ? "GitHub" : "Azure DevOps",
        repos: 0,
        workItems: 0,
        error: error instanceof Error ? error.message : "Sync failed",
      });
    }
  }

  // PAT fallback for ADO when OAuth is unavailable (enterprise AI style)
  if (
    env.AZURE_DEVOPS_ORG &&
    env.AZURE_DEVOPS_PAT &&
    !tokens.some((t) => t.provider === "microsoft-entra-id")
  ) {
    try {
      const result = await syncAzureDevops(
        userId,
        env.AZURE_DEVOPS_PAT,
        env.AZURE_DEVOPS_ORG,
        "pat"
      );
      reports.push({ provider: "Azure DevOps (PAT)", ...result });
    } catch (error) {
      reports.push({
        provider: "Azure DevOps (PAT)",
        repos: 0,
        workItems: 0,
        error: error instanceof Error ? error.message : "PAT sync failed",
      });
    }
  }

  return reports;
}
