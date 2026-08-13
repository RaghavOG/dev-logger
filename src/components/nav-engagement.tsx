"use client";

import { useEngagement } from "@/components/engagement-provider";

/** Small streak indicator shown in the sidebar. */
export function NavEngagement({ collapsed = false }: { collapsed?: boolean }) {
  const { engagement, loading } = useEngagement();

  if (loading || !engagement) return null;

  const { streak } = engagement;

  if (collapsed) {
    if (streak.loggedToday && streak.currentStreak > 0) {
      return (
        <div
          className="mx-auto my-2 flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-bold text-emerald-400"
          title={`${streak.currentStreak}-day streak 🔥`}
        >
          {streak.currentStreak}🔥
        </div>
      );
    }
    if (streak.streakAtRisk) {
      return (
        <div
          className="mx-auto my-2 flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs font-bold text-amber-400"
          title={`Streak at risk (${streak.currentStreak} days) — log today`}
        >
          ⚠️
        </div>
      );
    }
    return null;
  }

  if (streak.loggedToday && streak.currentStreak > 0) {
    return (
      <div className="mx-1 my-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
        <span className="font-medium text-emerald-400">
          {streak.currentStreak}-day streak 🔥
        </span>
        {streak.todayCount > 1 && (
          <span className="ml-1 text-emerald-400/70">
            · {streak.todayCount} today
          </span>
        )}
      </div>
    );
  }

  if (streak.streakAtRisk) {
    return (
      <div className="mx-1 my-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-400">
        Keep your {streak.currentStreak}-day streak — log today
      </div>
    );
  }

  if (!streak.loggedToday) {
    return (
      <div className="mx-1 my-2 rounded-lg border border-accent/30 bg-accent-soft px-3 py-2 text-xs text-accent">
        Haven&apos;t logged today yet
      </div>
    );
  }

  return null;
}
