import { prisma } from "@/lib/prisma";
import { embedTextWithUsage } from "@/lib/ai/client";
import { calculateLlmCost, usdToInr } from "@/lib/llm-pricing";
import { NotFoundError } from "@/server/auth-helpers";

export class QuotaExceededError extends Error {
  public currentSpend: number;
  public budget: number;

  constructor(message: string, currentSpend: number = 0, budget: number = 0) {
    super(message);
    this.name = "QuotaExceededError";
    this.currentSpend = currentSpend;
    this.budget = budget;
  }
}

export interface UserUsageSummary {
  userId: string;
  role: "USER" | "ADMIN" | "SUPER_ADMIN";
  monthlyBudgetUsd: number;
  monthlyBudgetInr: number;
  tokenQuotaMonthly: number;
  isQuotaBlocked: boolean;
  currentMonthSpendUsd: number;
  currentMonthSpendInr: number;
  currentMonthTokens: number;
  totalCallsMonth: number;
  percentSpendUsed: number;
  percentTokensUsed: number;
  isExceeded: boolean;
  remainingBudgetUsd: number;
  remainingBudgetInr: number;
  resetDate: string;
}

function daysInUtcMonth(year: number, monthZeroIndexed: number): number {
  return new Date(Date.UTC(year, monthZeroIndexed + 1, 0)).getUTCDate();
}

/**
 * Returns the start and end dates of the user's current billing cycle in UTC,
 * respecting their configured quotaResetDay (1..31, clamped to month length).
 */
export function getCycleRange(resetDay: number = 1, now: Date = new Date()) {
  const safeResetDay = Math.max(1, Math.min(31, Math.floor(resetDay || 1)));
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const currentDay = now.getUTCDate();

  const daysCurrent = daysInUtcMonth(year, month);
  const clampedCurrent = Math.min(safeResetDay, daysCurrent);

  let start: Date;
  let nextReset: Date;

  if (currentDay >= clampedCurrent) {
    start = new Date(Date.UTC(year, month, clampedCurrent, 0, 0, 0, 0));
    const nextMonthDays = daysInUtcMonth(year, month + 1);
    nextReset = new Date(
      Date.UTC(year, month + 1, Math.min(safeResetDay, nextMonthDays), 0, 0, 0, 0)
    );
  } else {
    const prevMonthDays = daysInUtcMonth(year, month - 1);
    start = new Date(
      Date.UTC(year, month - 1, Math.min(safeResetDay, prevMonthDays), 0, 0, 0, 0)
    );
    nextReset = new Date(Date.UTC(year, month, clampedCurrent, 0, 0, 0, 0));
  }

  const end = new Date(nextReset.getTime() - 1);
  const resetDateStr = nextReset.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

  return {
    start,
    end,
    nextReset,
    resetDateStr,
  };
}

/**
 * Retrieves comprehensive usage statistics and quota limits for a user.
 */
export async function getUserUsageSummary(userId: string): Promise<UserUsageSummary> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      monthlyBudgetUsd: true,
      tokenQuotaMonthly: true,
      quotaResetDay: true,
      isQuotaBlocked: true,
    },
  });

  if (!user) {
    throw new NotFoundError("User not found");
  }

  const { start, resetDateStr } = getCycleRange(user.quotaResetDay);

  // Aggregate current month spend & tokens from LlmCallLog
  const aggregate = await prisma.llmCallLog.aggregate({
    where: {
      userId,
      createdAt: { gte: start },
      status: "SUCCESS",
    },
    _sum: {
      costUsd: true,
      totalTokens: true,
    },
    _count: {
      id: true,
    },
  });

  const currentMonthSpendUsd = aggregate._sum.costUsd ?? 0;
  const currentMonthTokens = aggregate._sum.totalTokens ?? 0;
  const totalCallsMonth = aggregate._count.id ?? 0;

  const percentSpendUsed = user.monthlyBudgetUsd > 0
    ? Math.min(100, Math.round((currentMonthSpendUsd / user.monthlyBudgetUsd) * 100))
    : 0;

  const percentTokensUsed = user.tokenQuotaMonthly > 0
    ? Math.min(100, Math.round((currentMonthTokens / user.tokenQuotaMonthly) * 100))
    : 0;

  const isExceeded =
    user.isQuotaBlocked ||
    (user.monthlyBudgetUsd > 0 && currentMonthSpendUsd >= user.monthlyBudgetUsd) ||
    (user.tokenQuotaMonthly > 0 && currentMonthTokens >= user.tokenQuotaMonthly);

  const remainingBudgetUsd = Math.max(0, user.monthlyBudgetUsd - currentMonthSpendUsd);
  const currentMonthSpendInr = Math.round(usdToInr(currentMonthSpendUsd) * 100) / 100;
  const monthlyBudgetInr = Math.round(usdToInr(user.monthlyBudgetUsd));
  const remainingBudgetInr = Math.max(0, monthlyBudgetInr - currentMonthSpendInr);

  return {
    userId: user.id,
    role: user.role as "USER" | "ADMIN" | "SUPER_ADMIN",
    monthlyBudgetUsd: user.monthlyBudgetUsd,
    monthlyBudgetInr,
    tokenQuotaMonthly: user.tokenQuotaMonthly,
    isQuotaBlocked: user.isQuotaBlocked,
    currentMonthSpendUsd: Math.round(currentMonthSpendUsd * 10000) / 10000,
    currentMonthSpendInr,
    currentMonthTokens,
    totalCallsMonth,
    percentSpendUsed,
    percentTokensUsed,
    isExceeded,
    remainingBudgetUsd: Math.round(remainingBudgetUsd * 10000) / 10000,
    remainingBudgetInr,
    resetDate: resetDateStr,
  };
}

export async function assertUserWithinQuota(userId: string): Promise<void> {
  // Check Org-wide emergency killswitch
  const killswitch = await prisma.systemSetting.findUnique({
    where: { key: "global_llm_killswitch" },
  });
  if (killswitch?.value === "true") {
    throw new QuotaExceededError("AI operations are temporarily paused organization-wide by an administrator.");
  }

  const summary = await getUserUsageSummary(userId);

  if (summary.isQuotaBlocked) {
    throw new QuotaExceededError("Your account LLM access has been paused by an administrator.");
  }

  // Super admins have elevated privileges
  if (summary.role === "SUPER_ADMIN") {
    return;
  }

  if (summary.currentMonthSpendUsd >= summary.monthlyBudgetUsd) {
    throw new QuotaExceededError(
      `Monthly LLM budget limit reached ($${summary.currentMonthSpendUsd.toFixed(2)} / $${summary.monthlyBudgetUsd.toFixed(2)}). Contact your administrator to increase quota.`,
      summary.currentMonthSpendUsd,
      summary.monthlyBudgetUsd
    );
  }

  if (summary.currentMonthTokens >= summary.tokenQuotaMonthly) {
    throw new QuotaExceededError(
      `Monthly token quota reached (${summary.currentMonthTokens.toLocaleString()} / ${summary.tokenQuotaMonthly.toLocaleString()} tokens). Contact your administrator.`,
      summary.currentMonthSpendUsd,
      summary.monthlyBudgetUsd
    );
  }
}

/**
 * Records an LLM invocation in the audit log, calculating exact USD spend.
 */
export async function recordLlmUsage(
  userId: string,
  data: {
    model: string;
    endpoint: string;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    latencyMs?: number;
    status?: "SUCCESS" | "FAILED" | "RATE_LIMITED" | "QUOTA_EXCEEDED";
    errorMessage?: string;
    metadata?: Record<string, unknown>;
  }
) {
  const promptTokens = data.promptTokens ?? 0;
  const completionTokens = data.completionTokens ?? 0;
  const totalTokens = data.totalTokens ?? promptTokens + completionTokens;
  const latencyMs = data.latencyMs ?? 0;
  const status = data.status ?? "SUCCESS";

  const costUsd = calculateLlmCost(data.model, promptTokens, completionTokens);

  try {
    return await prisma.llmCallLog.create({
      data: {
        userId,
        model: data.model,
        endpoint: data.endpoint,
        promptTokens,
        completionTokens,
        totalTokens,
        costUsd,
        latencyMs,
        status,
        errorMessage: data.errorMessage,
        metadata: data.metadata ? JSON.parse(JSON.stringify(data.metadata)) : undefined,
      },
    });
  } catch (err) {
    console.error("[quota-service] Failed to record LLM usage:", err);
    return null;
  }
}

/**
 * Generate an embedding while enforcing user quota and recording token/cost usage.
 * In non-strict mode (default for ingestion), quota exceeded returns [] instead of failing CRUD.
 */
export async function embedTextWithQuota(
  userId: string,
  text: string,
  endpoint: string = "EMBEDDING",
  options: { modelId?: string; strict?: boolean } = {}
): Promise<number[]> {
  try {
    await assertUserWithinQuota(userId);
  } catch (err) {
    if (options.strict) throw err;
    return [];
  }

  const start = Date.now();
  const result = await embedTextWithUsage(text, { modelId: options.modelId });
  const latencyMs = Date.now() - start;

  if (result.embedding.length > 0) {
    await recordLlmUsage(userId, {
      model: result.model,
      endpoint,
      promptTokens: result.promptTokens,
      totalTokens: result.totalTokens,
      latencyMs,
      status: "SUCCESS",
    });
  }

  return result.embedding;
}
