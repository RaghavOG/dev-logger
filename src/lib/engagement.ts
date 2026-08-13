import { format, subDays } from "date-fns";

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  loggedToday: boolean;
  todayCount: number;
  streakAtRisk: boolean;
  lastLoggedDate: string | null;
}

/** Compute logging streak from distinct ISO date strings (yyyy-MM-dd). */
export function computeStreak(logDates: string[]): StreakInfo {
  const dates = new Set(logDates);
  const today = format(new Date(), "yyyy-MM-dd");
  const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");

  const loggedToday = dates.has(today);
  const todayCount = 0; // caller fills from separate count if needed
  const sorted = [...dates].sort().reverse();
  const lastLoggedDate = sorted[0] ?? null;

  let currentStreak = 0;
  if (loggedToday) {
    let d = new Date();
    while (dates.has(format(d, "yyyy-MM-dd"))) {
      currentStreak++;
      d = subDays(d, 1);
    }
  } else if (dates.has(yesterday)) {
    let d = subDays(new Date(), 1);
    while (dates.has(format(d, "yyyy-MM-dd"))) {
      currentStreak++;
      d = subDays(d, 1);
    }
  }

  const longestStreak = computeLongestStreak(dates);
  const streakAtRisk = !loggedToday && dates.has(yesterday) && currentStreak > 0;

  return {
    currentStreak,
    longestStreak,
    loggedToday,
    todayCount,
    streakAtRisk,
    lastLoggedDate,
  };
}

function computeLongestStreak(dates: Set<string>): number {
  if (dates.size === 0) return 0;
  const sorted = [...dates].sort();
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 1) {
      run++;
      best = Math.max(best, run);
    } else if (diffDays > 1) {
      run = 1;
    }
  }
  return best;
}

export function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export interface Milestone {
  id: string;
  label: string;
  achieved: boolean;
  progress: number;
  target: number;
}

export function computeMilestones(
  totalLogs: number,
  currentStreak: number
): Milestone[] {
  const defs = [
    { id: "first", label: "First log", target: 1, progress: totalLogs },
    { id: "week", label: "7-day streak", target: 7, progress: currentStreak },
    { id: "25", label: "25 entries", target: 25, progress: totalLogs },
    { id: "100", label: "100 entries", target: 100, progress: totalLogs },
  ];
  return defs.map((d) => ({
    id: d.id,
    label: d.label,
    target: d.target,
    progress: Math.min(d.progress, d.target),
    achieved: d.progress >= d.target,
  }));
}

export function nextMilestone(milestones: Milestone[]): Milestone | null {
  return milestones.find((m) => !m.achieved) ?? null;
}
