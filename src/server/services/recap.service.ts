import { format, startOfWeek, subDays } from "date-fns";
import { formatUtcDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { computeStreak } from "@/lib/engagement";

export interface WeeklyRecap {
  weekStart: string;
  weekEnd: string;
  logsThisWeek: number;
  activeRepos: number;
  adoItemsClosed: number;
  currentStreak: number;
  longestStreak: number;
  topProject: string | null;
}

export async function getWeeklyRecap(userId: string): Promise<WeeklyRecap> {
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = now;

  const [weekLogs, weekRepoIds, adoClosed, distinctDates, topProjectRow] =
    await Promise.all([
      prisma.logEntry.count({
        where: { userId, date: { gte: weekStart, lte: weekEnd } },
      }),
      prisma.logEntry.findMany({
        where: {
          userId,
          date: { gte: weekStart, lte: weekEnd },
          repoId: { not: null },
        },
        select: { repoId: true },
        distinct: ["repoId"],
      }),
      prisma.workItem.count({
        where: {
          userId,
          source: "AZURE_DEVOPS",
          status: "DONE",
          updatedAt: { gte: weekStart },
        },
      }),
      prisma.logEntry.findMany({
        where: { userId },
        distinct: ["date"],
        select: { date: true },
        orderBy: { date: "desc" },
      }),
      prisma.workItem.findMany({
        where: {
          userId,
          source: "AZURE_DEVOPS",
          projectName: { not: null },
          updatedAt: { gte: weekStart },
        },
        select: { projectName: true },
      }),
    ]);

  const dateStrings = distinctDates.map((d) => formatUtcDate(d.date));
  const streak = computeStreak(dateStrings);

  const projectCounts = new Map<string, number>();
  for (const row of topProjectRow) {
    if (!row.projectName) continue;
    projectCounts.set(
      row.projectName,
      (projectCounts.get(row.projectName) ?? 0) + 1
    );
  }
  const topProject =
    [...projectCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  return {
    weekStart: format(weekStart, "yyyy-MM-dd"),
    weekEnd: format(weekEnd, "yyyy-MM-dd"),
    logsThisWeek: weekLogs,
    activeRepos: weekRepoIds.length,
    adoItemsClosed: adoClosed,
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    topProject,
  };
}

export interface StandupExport {
  markdown: string;
  plain: string;
  generatedAt: string;
}

/** Standup-ready summary: yesterday, today, open ADO items. */
export async function buildStandupExport(userId: string): Promise<StandupExport> {
  const today = new Date();
  const todayStr = format(today, "yyyy-MM-dd");
  const yesterdayStr = format(subDays(today, 1), "yyyy-MM-dd");

  const [yesterdayLogs, todayLogs, openItems] = await Promise.all([
    prisma.logEntry.findMany({
      where: { userId, date: new Date(yesterdayStr) },
      orderBy: { createdAt: "asc" },
      include: {
        repo: { select: { name: true } },
        workItem: { select: { title: true, externalRef: true } },
      },
      omit: { embedding: true },
    }),
    prisma.logEntry.findMany({
      where: { userId, date: new Date(todayStr) },
      orderBy: { createdAt: "asc" },
      include: {
        repo: { select: { name: true } },
        workItem: { select: { title: true, externalRef: true } },
      },
      omit: { embedding: true },
    }),
    prisma.workItem.findMany({
      where: {
        userId,
        source: "AZURE_DEVOPS",
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
      orderBy: { updatedAt: "desc" },
      take: 15,
      omit: { embedding: true },
    }),
  ]);

  const formatLog = (log: (typeof yesterdayLogs)[0]) => {
    const wi = log.workItem
      ? log.workItem.externalRef
        ? `#${log.workItem.externalRef} ${log.workItem.title}`
        : log.workItem.title
      : null;
    const repo = log.repo?.name;
    const prefix = [wi, repo].filter(Boolean).join(" · ");
    return prefix ? `- ${log.content} _(${prefix})_` : `- ${log.content}`;
  };

  const formatItem = (item: (typeof openItems)[0]) => {
    const id = item.externalRef ? `#${item.externalRef}` : "";
    const iter = item.iterationPath?.split("\\").pop();
    const suffix = [item.adoState ?? item.status, iter].filter(Boolean).join(" · ");
    return `- ${id} ${item.title}${suffix ? ` _(${suffix})_` : ""}`;
  };

  const mdSections = [
    `# Standup — ${format(today, "EEEE, MMM d, yyyy")}`,
    "",
    "## Yesterday",
    ...(yesterdayLogs.length
      ? yesterdayLogs.map(formatLog)
      : ["- _No logs for yesterday_"]),
    "",
    "## Today",
    ...(todayLogs.length
      ? todayLogs.map(formatLog)
      : ["- _Nothing logged yet today_"]),
    "",
    "## In progress (ADO)",
    ...(openItems.length
      ? openItems.map(formatItem)
      : ["- _No open work items — sync from ADO_"]),
    "",
    "## Blockers",
    "- _Add blockers manually or tag logs with `blocker`_",
  ];

  const plainSections = [
    `Standup — ${format(today, "EEEE, MMM d, yyyy")}`,
    "",
    "Yesterday:",
    ...(yesterdayLogs.length
      ? yesterdayLogs.map((l) => `• ${l.content}`)
      : ["• (none)"]),
    "",
    "Today:",
    ...(todayLogs.length
      ? todayLogs.map((l) => `• ${l.content}`)
      : ["• (none yet)"]),
    "",
    "In progress:",
    ...(openItems.length
      ? openItems.map(
          (i) =>
            `• ${i.externalRef ? `#${i.externalRef} ` : ""}${i.title}`
        )
      : ["• (none)"]),
    "",
    "Blockers:",
    "• ",
  ];

  return {
    markdown: mdSections.join("\n"),
    plain: plainSections.join("\n"),
    generatedAt: new Date().toISOString(),
  };
}
