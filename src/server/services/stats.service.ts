import { format, subDays } from "date-fns";
import { formatUtcDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export interface DashboardStats {
  totals: {
    logs: number;
    repos: number;
    workItems: number;
    notes: number;
    openWorkItems: number;
    doneWorkItems: number;
  };
  recentLogs: Array<{
    id: string;
    content: string;
    date: string;
    repoName: string | null;
  }>;
  activityByDay: Array<{ date: string; count: number }>;
  topRepos: Array<{ name: string; logCount: number }>;
  workItemsByType: { BUG: number; STORY: number; TASK: number };
}

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const since = subDays(new Date(), 365);

  const [logs, repos, workItems, notes, recentLogs, dailyCounts, repoCounts] =
    await Promise.all([
      prisma.logEntry.count({ where: { userId } }),
      prisma.repo.count({ where: { userId } }),
      prisma.workItem.count({ where: { userId } }),
      prisma.note.count({ where: { userId } }),
      prisma.logEntry.findMany({
        where: { userId },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        take: 5,
        include: { repo: { select: { name: true } } },
        omit: { embedding: true },
      }),
      prisma.$queryRaw<Array<{ date: Date; count: bigint }>>`
        SELECT date, COUNT(*)::bigint as count
        FROM "LogEntry"
        WHERE "userId" = ${userId} AND date >= ${since}
        GROUP BY date
        ORDER BY date DESC
        LIMIT 365
      `,
      prisma.logEntry.groupBy({
        by: ["repoId"],
        where: { userId, repoId: { not: null } },
        _count: true,
      }),
    ]);

  const [openWorkItems, doneWorkItems, bugs, stories, tasks] = await Promise.all([
    prisma.workItem.count({ where: { userId, status: "OPEN" } }),
    prisma.workItem.count({ where: { userId, status: "DONE" } }),
    prisma.workItem.count({ where: { userId, type: "BUG" } }),
    prisma.workItem.count({ where: { userId, type: "STORY" } }),
    prisma.workItem.count({ where: { userId, type: "TASK" } }),
  ]);

  const repoNames = new Map(
    (
      await prisma.repo.findMany({
        where: { userId },
        select: { id: true, name: true },
      })
    ).map((r) => [r.id, r.name])
  );

  return {
    totals: {
      logs,
      repos,
      workItems,
      notes,
      openWorkItems,
      doneWorkItems,
    },
    recentLogs: recentLogs.map((l) => ({
      id: l.id,
      content: l.content.slice(0, 120),
      date: formatUtcDate(l.date),
      repoName: l.repo?.name ?? null,
    })),
    activityByDay: dailyCounts.map((d) => ({
      date: formatUtcDate(d.date),
      count: Number(d.count),
    })),
    topRepos: repoCounts
      .sort((a, b) => b._count - a._count)
      .slice(0, 5)
      .map((r) => ({
        name: repoNames.get(r.repoId!) ?? "unknown",
        logCount: r._count,
      })),
    workItemsByType: { BUG: bugs, STORY: stories, TASK: tasks },
  };
}
