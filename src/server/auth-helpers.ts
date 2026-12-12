import { auth } from "@/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export class UnauthorizedError extends Error {
  constructor(message: string = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  constructor(message: string = "Forbidden: Insufficient privileges") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends Error {
  constructor(message: string = "Resource not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

/**
 * Validates API key from request headers if present.
 */
async function resolveApiKeyUser(): Promise<string | null> {
  try {
    const reqHeaders = await headers();
    const apiKeyHeader = reqHeaders.get("x-api-key") || reqHeaders.get("authorization");
    if (!apiKeyHeader) return null;

    let rawKey = apiKeyHeader.trim();
    if (rawKey.toLowerCase().startsWith("bearer ")) {
      rawKey = rawKey.slice(7).trim();
    }

    if (!rawKey.startsWith("dl_live_")) return null;

    const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
    const apiKey = await prisma.apiKey.findUnique({
      where: { keyHash },
      select: { id: true, userId: true },
    });

    if (apiKey) {
      // Update lastUsedAt asynchronously
      prisma.apiKey
        .update({
          where: { id: apiKey.id },
          data: { lastUsedAt: new Date() },
        })
        .catch(() => {});
      return apiKey.userId;
    }
  } catch {
    // Ignore header resolution errors in edge contexts
  }
  return null;
}

/**
 * Returns the authenticated user's ID or throws UnauthorizedError.
 * Supports both NextAuth session cookies and x-api-key / Bearer tokens.
 */
export async function requireUserId(): Promise<string> {
  // 1. Try API key header
  const apiKeyUserId = await resolveApiKeyUser();
  if (apiKeyUserId) return apiKeyUserId;

  // 2. Try browser session
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) throw new UnauthorizedError();
  return userId;
}

/**
 * Returns the full authenticated User record with role and quotas.
 */
export async function requireUser() {
  const userId = await requireUserId();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      monthlyBudgetUsd: true,
      tokenQuotaMonthly: true,
      isQuotaBlocked: true,
    },
  });

  if (!user) throw new UnauthorizedError("User profile not found");
  return user;
}

/**
 * Requires ADMIN or SUPER_ADMIN role.
 */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    throw new ForbiddenError("Administrator access required for this action.");
  }
  return user;
}

/**
 * Requires SUPER_ADMIN role.
 */
export async function requireSuperAdmin() {
  const user = await requireUser();
  if (user.role !== "SUPER_ADMIN") {
    throw new ForbiddenError("Super Administrator access required for this action.");
  }
  return user;
}
