import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";

export interface ProviderToken {
  provider: "github" | "microsoft-entra-id";
  accessToken: string;
}

/**
 * Resolve usable OAuth access tokens for the user's linked providers.
 * Entra ID tokens expire hourly, so they are refreshed with the stored
 * refresh token when needed.
 */
export async function getProviderTokens(userId: string): Promise<ProviderToken[]> {
  const accounts = await prisma.account.findMany({
    where: { userId, provider: { in: ["github", "microsoft-entra-id"] } },
  });

  const tokens: ProviderToken[] = [];
  for (const account of accounts) {
    if (!account.access_token) continue;

    if (account.provider === "github") {
      tokens.push({ provider: "github", accessToken: account.access_token });
      continue;
    }

    const expired =
      account.expires_at !== null && account.expires_at * 1000 < Date.now() + 60_000;
    if (!expired) {
      tokens.push({
        provider: "microsoft-entra-id",
        accessToken: account.access_token,
      });
      continue;
    }

    const refreshed = await refreshEntraToken(account.id, account.refresh_token);
    if (refreshed) {
      tokens.push({ provider: "microsoft-entra-id", accessToken: refreshed });
    }
  }
  return tokens;
}

async function refreshEntraToken(
  accountId: string,
  refreshToken: string | null
): Promise<string | null> {
  if (!refreshToken || !env.AUTH_MICROSOFT_ENTRA_ID_ISSUER) return null;

  // issuer: https://login.microsoftonline.com/<tenant>/v2.0
  const tokenEndpoint = `${env.AUTH_MICROSOFT_ENTRA_ID_ISSUER.replace(/\/v2\.0$/, "")}/oauth2/v2.0/token`;

  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.AUTH_MICROSOFT_ENTRA_ID_ID!,
      client_secret: env.AUTH_MICROSOFT_ENTRA_ID_SECRET!,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    console.warn("[sync] Entra token refresh failed:", await response.text());
    return null;
  }

  const data = (await response.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };

  await prisma.account.update({
    where: { id: accountId },
    data: {
      access_token: data.access_token,
      refresh_token: data.refresh_token ?? refreshToken,
      expires_at: Math.floor(Date.now() / 1000) + data.expires_in,
    },
  });

  return data.access_token;
}
