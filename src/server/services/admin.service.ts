import { prisma } from "@/lib/prisma";
import { USD_TO_INR_RATE, usdToInr } from "@/lib/llm-pricing";
import { ForbiddenError, NotFoundError } from "@/server/auth-helpers";
import { getCycleRange } from "@/server/services/quota.service";
import { subDays, format, startOfDay, startOfMonth, getDate, getDaysInMonth } from "date-fns";

export interface AdminOverviewStats {
  totals: {
    totalSpendUsd: number;
    totalSpendInr: number;
    totalTokens: number;
    promptTokens: number;
    completionTokens: number;
    totalCalls: number;
    activeUsersCount: number;
    avgLatencyMs: number;
    projectedMonthSpendUsd: number;
    projectedMonthSpendInr: number;
    dailyRunRateUsd: number;
    dailyRunRateInr: number;
    globalKillswitch: boolean;
  };
  modelBreakdown: Array<{
    model: string;
    callCount: number;
    totalTokens: number;
    costUsd: number;
    costInr: number;
    percentCost: number;
  }>;
  dailyTrend: Array<{
    date: string;
    costUsd: number;
    costInr: number;
    tokens: number;
    callCount: number;
  }>;
  topSpenders: Array<{
    userId: string;
    name: string;
    email: string;
    role: string;
    monthlyBudgetUsd: number;
    monthlyBudgetInr: number;
    currentMonthSpendUsd: number;
    currentMonthSpendInr: number;
    percentUsed: number;
    totalTokens: number;
    isQuotaBlocked: boolean;
  }>;
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const now = new Date();
  const currentMonthStart = startOfMonth(now);
  const currentDayOfMonth = getDate(now);
  const daysInCurrentMonth = getDaysInMonth(now);

  // 1. Overall Aggregation
  const [overall, currentMonthAgg, activeUsersCount, killswitchSetting] = await Promise.all([
    prisma.llmCallLog.aggregate({
      _sum: {
        costUsd: true,
        totalTokens: true,
        promptTokens: true,
        completionTokens: true,
      },
      _avg: {
        latencyMs: true,
      },
      _count: {
        id: true,
      },
    }),
    prisma.llmCallLog.aggregate({
      where: {
        createdAt: { gte: currentMonthStart },
        status: "SUCCESS",
      },
      _sum: {
        costUsd: true,
      },
    }),
    prisma.user.count(),
    prisma.systemSetting.findUnique({
      where: { key: "global_llm_killswitch" },
    }),
  ]);

  const monthSpendUsd = currentMonthAgg._sum.costUsd || 0;
  const totalSpendUsd = overall._sum.costUsd || 0;
  const dailyRunRateUsd = currentDayOfMonth > 0 ? monthSpendUsd / currentDayOfMonth : 0;
  const projectedMonthSpendUsd = dailyRunRateUsd * daysInCurrentMonth;
  const globalKillswitch = killswitchSetting?.value === "true";

  // 2. Model Breakdown
  const modelGroups = await prisma.llmCallLog.groupBy({
    by: ["model"],
    _sum: {
      costUsd: true,
      totalTokens: true,
    },
    _count: {
      id: true,
    },
    orderBy: {
      _sum: {
        costUsd: "desc",
      },
    },
  });

  const modelBreakdown = modelGroups.map((g: any) => {
    const cost = g._sum?.costUsd || 0;
    return {
      model: g.model,
      callCount: g._count?.id || 0,
      totalTokens: g._sum?.totalTokens || 0,
      costUsd: Math.round(cost * 10000) / 10000,
      costInr: Math.round(usdToInr(cost) * 100) / 100,
      percentCost: totalSpendUsd > 0 ? Math.round((cost / totalSpendUsd) * 100) : 0,
    };
  });

  // 3. 30-Day Trend
  const thirtyDaysAgo = startOfDay(subDays(new Date(), 29));
  const recentLogs = await prisma.llmCallLog.findMany({
    where: {
      createdAt: { gte: thirtyDaysAgo },
    },
    select: {
      createdAt: true,
      costUsd: true,
      totalTokens: true,
    },
  });

  const dayMap = new Map<string, { costUsd: number; tokens: number; callCount: number }>();
  for (let i = 29; i >= 0; i--) {
    const dStr = format(subDays(new Date(), i), "yyyy-MM-dd");
    dayMap.set(dStr, { costUsd: 0, tokens: 0, callCount: 0 });
  }

  for (const log of recentLogs) {
    const dStr = format(log.createdAt, "yyyy-MM-dd");
    const entry = dayMap.get(dStr);
    if (entry) {
      entry.costUsd += log.costUsd;
      entry.tokens += log.totalTokens;
      entry.callCount += 1;
    }
  }

  const dailyTrend = Array.from(dayMap.entries()).map(([date, data]) => ({
    date,
    costUsd: Math.round(data.costUsd * 10000) / 10000,
    costInr: Math.round(usdToInr(data.costUsd) * 100) / 100,
    tokens: data.tokens,
    callCount: data.callCount,
  }));

  // 4. Top Spenders
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      monthlyBudgetUsd: true,
      tokenQuotaMonthly: true,
      isQuotaBlocked: true,
      llmCallLogs: {
        where: {
          createdAt: { gte: currentMonthStart },
          status: "SUCCESS",
        },
        select: {
          costUsd: true,
          totalTokens: true,
        },
      },
    },
  });

  const topSpenders = users
    .map((u) => {
      const spendUsd = u.llmCallLogs.reduce((acc: number, c: { costUsd: number }) => acc + c.costUsd, 0);
      const tokens = u.llmCallLogs.reduce((acc: number, c: { totalTokens: number }) => acc + c.totalTokens, 0);
      const percentUsed =
        u.monthlyBudgetUsd > 0 ? Math.min(100, Math.round((spendUsd / u.monthlyBudgetUsd) * 100)) : 0;

      return {
        userId: u.id,
        name: u.name || u.email.split("@")[0],
        email: u.email,
        role: u.role,
        monthlyBudgetUsd: u.monthlyBudgetUsd,
        monthlyBudgetInr: Math.round(usdToInr(u.monthlyBudgetUsd)),
        currentMonthSpendUsd: Math.round(spendUsd * 10000) / 10000,
        currentMonthSpendInr: Math.round(usdToInr(spendUsd) * 100) / 100,
        percentUsed,
        totalTokens: tokens,
        isQuotaBlocked: u.isQuotaBlocked,
      };
    })
    .sort((a, b) => b.currentMonthSpendUsd - a.currentMonthSpendUsd)
    .slice(0, 10);

  return {
    totals: {
      totalSpendUsd: Math.round(totalSpendUsd * 10000) / 10000,
      totalSpendInr: Math.round(usdToInr(totalSpendUsd) * 100) / 100,
      totalTokens: overall._sum.totalTokens || 0,
      promptTokens: overall._sum.promptTokens || 0,
      completionTokens: overall._sum.completionTokens || 0,
      totalCalls: overall._count.id || 0,
      activeUsersCount,
      avgLatencyMs: Math.round(overall._avg.latencyMs || 0),
      projectedMonthSpendUsd: Math.round(projectedMonthSpendUsd * 100) / 100,
      projectedMonthSpendInr: Math.round(usdToInr(projectedMonthSpendUsd) * 100) / 100,
      dailyRunRateUsd: Math.round(dailyRunRateUsd * 1000) / 1000,
      dailyRunRateInr: Math.round(usdToInr(dailyRunRateUsd) * 100) / 100,
      globalKillswitch,
    },
    modelBreakdown,
    dailyTrend,
    topSpenders,
  };
}

export async function getAdminUsersList(options?: {
  search?: string;
  role?: string;
  page?: number;
  limit?: number;
}) {
  const page = options?.page || 1;
  const limit = options?.limit || 50;
  const skip = (page - 1) * limit;

  const where: any = {};
  if (options?.search) {
    where.OR = [
      { name: { contains: options.search, mode: "insensitive" } },
      { email: { contains: options.search, mode: "insensitive" } },
    ];
  }
  if (options?.role && ["USER", "ADMIN", "SUPER_ADMIN"].includes(options.role)) {
    where.role = options.role;
  }

  const cycleLookback = subDays(new Date(), 32);

  const [totalCount, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { email: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        monthlyBudgetUsd: true,
        tokenQuotaMonthly: true,
        quotaResetDay: true,
        isQuotaBlocked: true,
        llmCallLogs: {
          where: {
            createdAt: { gte: cycleLookback },
            status: "SUCCESS",
          },
          select: {
            costUsd: true,
            totalTokens: true,
            createdAt: true,
          },
        },
      },
    }),
  ]);

  const mappedUsers = users.map((u) => {
    const { start: cycleStart } = getCycleRange(u.quotaResetDay);
    const cycleLogs = u.llmCallLogs.filter((c) => c.createdAt >= cycleStart);
    const spendUsd = cycleLogs.reduce((acc: number, c: { costUsd: number }) => acc + c.costUsd, 0);
    const tokens = cycleLogs.reduce((acc: number, c: { totalTokens: number }) => acc + c.totalTokens, 0);
    const percentUsed =
      u.monthlyBudgetUsd > 0 ? Math.min(100, Math.round((spendUsd / u.monthlyBudgetUsd) * 100)) : 0;

    return {
      id: u.id,
      name: u.name || u.email.split("@")[0],
      email: u.email,
      role: u.role,
      monthlyBudgetUsd: u.monthlyBudgetUsd,
      monthlyBudgetInr: Math.round(usdToInr(u.monthlyBudgetUsd)),
      tokenQuotaMonthly: u.tokenQuotaMonthly,
      isQuotaBlocked: u.isQuotaBlocked,
      currentSpendUsd: Math.round(spendUsd * 10000) / 10000,
      currentSpendInr: Math.round(usdToInr(spendUsd) * 100) / 100,
      totalTokens: tokens,
      totalCalls: cycleLogs.length,
      percentUsed,
    };
  });

  return {
    users: mappedUsers,
    pagination: {
      page,
      limit,
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
    },
  };
}

export async function getUserDetailedUsage(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      monthlyBudgetUsd: true,
      tokenQuotaMonthly: true,
      quotaResetDay: true,
      isQuotaBlocked: true,
    },
  });

  if (!user) throw new NotFoundError("User not found");

  const [logs, modelGroups] = await Promise.all([
    prisma.llmCallLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.llmCallLog.groupBy({
      by: ["model"],
      where: { userId },
      _sum: { costUsd: true, totalTokens: true },
      _count: { id: true },
    }),
  ]);

  return {
    user: {
      ...user,
      monthlyBudgetInr: Math.round(usdToInr(user.monthlyBudgetUsd)),
    },
    recentLogs: logs.map((l: any) => ({
      ...l,
      costInr: Math.round(usdToInr(l.costUsd) * 10000) / 10000,
    })),
    modelsUsed: modelGroups.map((g: any) => {
      const costUsd = g._sum.costUsd || 0;
      return {
        model: g.model,
        count: g._count.id,
        costUsd: Math.round(costUsd * 10000) / 10000,
        costInr: Math.round(usdToInr(costUsd) * 100) / 100,
        tokens: g._sum.totalTokens || 0,
      };
    }),
  };
}

export async function updateUserQuotaAndRole(
  actorRole: "ADMIN" | "SUPER_ADMIN",
  targetUserId: string,
  data: {
    role?: "USER" | "ADMIN" | "SUPER_ADMIN";
    monthlyBudgetUsd?: number;
    tokenQuotaMonthly?: number;
    isQuotaBlocked?: boolean;
    resetUsage?: boolean;
  }
) {
  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true },
  });
  if (!targetUser) {
    throw new NotFoundError("User not found");
  }

  // Only SUPER_ADMIN can modify ADMIN/SUPER_ADMIN accounts or assign non-USER roles
  if (actorRole !== "SUPER_ADMIN") {
    if (targetUser.role === "ADMIN" || targetUser.role === "SUPER_ADMIN") {
      throw new ForbiddenError("Only Super Administrators can modify Admin or Super Admin accounts.");
    }
    if (data.role && data.role !== "USER") {
      throw new ForbiddenError("Only Super Administrators can promote users to Admin or Super Admin.");
    }
  }

  const updateData: any = {};
  if (data.role) updateData.role = data.role;
  if (typeof data.monthlyBudgetUsd === "number") updateData.monthlyBudgetUsd = data.monthlyBudgetUsd;
  if (typeof data.tokenQuotaMonthly === "number") updateData.tokenQuotaMonthly = data.tokenQuotaMonthly;
  if (typeof data.isQuotaBlocked === "boolean") updateData.isQuotaBlocked = data.isQuotaBlocked;

  const updatedUser = await prisma.user.update({
    where: { id: targetUserId },
    data: updateData,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      monthlyBudgetUsd: true,
      tokenQuotaMonthly: true,
      isQuotaBlocked: true,
    },
  });

  // Optional usage reset
  if (data.resetUsage) {
    await prisma.llmCallLog.deleteMany({
      where: { userId: targetUserId },
    });
  }

  return {
    ...updatedUser,
    monthlyBudgetInr: Math.round(usdToInr(updatedUser.monthlyBudgetUsd)),
  };
}

export async function getLlmAuditLogs(options?: {
  userId?: string;
  model?: string;
  endpoint?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const page = options?.page || 1;
  const limit = options?.limit || 50;
  const skip = (page - 1) * limit;

  const where: any = {};
  if (options?.userId) where.userId = options.userId;
  if (options?.model) where.model = options.model;
  if (options?.endpoint) where.endpoint = options.endpoint;
  if (options?.status) where.status = options.status;

  const [totalCount, logs] = await Promise.all([
    prisma.llmCallLog.count({ where }),
    prisma.llmCallLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  return {
    logs: logs.map((l: any) => ({
      id: l.id,
      userId: l.userId,
      userName: l.user.name || l.user.email.split("@")[0],
      userEmail: l.user.email,
      model: l.model,
      provider: l.provider,
      endpoint: l.endpoint,
      promptTokens: l.promptTokens,
      completionTokens: l.completionTokens,
      totalTokens: l.totalTokens,
      costUsd: l.costUsd,
      costInr: Math.round(usdToInr(l.costUsd) * 10000) / 10000,
      latencyMs: l.latencyMs,
      status: l.status,
      errorMessage: l.errorMessage,
      createdAt: l.createdAt,
    })),
    pagination: {
      page,
      limit,
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
    },
  };
}

export async function exportLlmAuditLogsCsv(): Promise<string> {
  const logs = await prisma.llmCallLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 5000,
    include: {
      user: { select: { email: true } },
    },
  });

  const headers = [
    "Log ID",
    "User Email",
    "Model",
    "Provider",
    "Endpoint",
    "Prompt Tokens",
    "Completion Tokens",
    "Total Tokens",
    "Cost INR (₹)",
    "Cost USD ($)",
    "Latency MS",
    "Status",
    "Timestamp",
  ];

  const rows = logs.map((l) => [
    `"${l.id}"`,
    `"${l.user?.email || l.userId}"`,
    `"${l.model}"`,
    `"${l.provider}"`,
    `"${l.endpoint}"`,
    l.promptTokens,
    l.completionTokens,
    l.totalTokens,
    usdToInr(l.costUsd).toFixed(4),
    l.costUsd.toFixed(6),
    l.latencyMs,
    `"${l.status}"`,
    `"${l.createdAt.toISOString()}"`,
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

export async function getSystemSettings() {
  const settings = await prisma.systemSetting.findMany();
  const map: Record<string, string> = {};
  for (const s of settings) map[s.key] = s.value;
  return map;
}

export async function updateSystemSetting(key: string, value: string) {
  return prisma.systemSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}
