import { formatUtcDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import {
  computeMilestones,
  computeStreak,
  nextMilestone,
  type Milestone,
  type StreakInfo,
} from "@/lib/engagement";

export interface EngagementStats {
  streak: StreakInfo;
  milestones: Milestone[];
  nextMilestone: Milestone | null;
  totalLogs: number;
  thisWeekCount: number;
}

export async function getEngagementStats(userId: string): Promise<EngagementStats> {
  const today = formatUtcDate(new Date());

  const [distinctDates, todayCount, totalLogs, weekLogs] = await Promise.all([
    prisma.$queryRaw<Array<{ date: Date }>>`
      SELECT DISTINCT date FROM "LogEntry"
      WHERE "userId" = ${userId}
      ORDER BY date DESC
    `,
    prisma.logEntry.count({
      where: { userId, date: new Date(today) },
    }),
    prisma.logEntry.count({ where: { userId } }),
    prisma.logEntry.count({
      where: {
        userId,
        date: { gte: subDaysStart(7) },
      },
    }),
  ]);

  const dateStrings = distinctDates.map((d) => formatUtcDate(d.date));
  const streak = computeStreak(dateStrings);
  streak.todayCount = todayCount;

  const milestones = computeMilestones(totalLogs, streak.currentStreak);

  return {
    streak,
    milestones,
    nextMilestone: nextMilestone(milestones),
    totalLogs,
    thisWeekCount: weekLogs,
  };
}

function subDaysStart(days: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days, 0, 0, 0, 0));
}
