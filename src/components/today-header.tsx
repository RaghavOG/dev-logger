"use client";

import Link from "next/link";
import { format } from "date-fns";
import { useEngagement } from "@/components/engagement-provider";
import { greetingForHour } from "@/lib/engagement";

export function TodayHeader({
  userName,
  onLogClick,
}: {
  userName?: string;
  onLogClick?: () => void;
}) {
  const { engagement, loading } = useEngagement();

  const hour = new Date().getHours();
  const greeting = greetingForHour(hour);
  const todayLabel = format(new Date(), "EEEE, MMMM d");
  const firstName = userName?.split(" ")[0];

  if (loading || !engagement) {
    return <div className="skeleton mb-6 h-28 rounded-xl" />;
  }

  const { streak, nextMilestone: next } = engagement;

  return (
    <div className="card animate-fade-up mb-6 overflow-hidden p-0">
      <div className="bg-gradient-to-r from-accent/10 via-accent-2/5 to-transparent px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              {todayLabel}
            </p>
            <h1 className="mt-1 text-xl font-semibold">
              {greeting}
              {firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {streak.loggedToday
                ? `You've logged ${streak.todayCount} ${streak.todayCount === 1 ? "entry" : "entries"} today. Nice work.`
                : streak.streakAtRisk
                  ? `Log today to keep your ${streak.currentStreak}-day streak alive.`
                  : streak.currentStreak > 0
                    ? "Start a new streak — what did you work on today?"
                    : "Capture what you did today — future you will thank you."}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <StreakBadge
              count={streak.currentStreak}
              atRisk={streak.streakAtRisk}
              loggedToday={streak.loggedToday}
              longestStreak={streak.longestStreak}
            />
            {!streak.loggedToday && onLogClick && (
              <button onClick={onLogClick} className="btn-primary text-sm">
                Log now
              </button>
            )}
          </div>
        </div>

        {next && !next.achieved && (
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs text-muted">
              <span>Next: {next.label}</span>
              <span>
                {next.progress}/{next.target}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-all duration-700"
                style={{ width: `${(next.progress / next.target) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {!streak.loggedToday && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-soft bg-surface-2/50 px-5 py-2.5 text-xs text-muted">
          <span>
            {engagement.thisWeekCount} entries this week · {engagement.totalLogs}{" "}
            all time
          </span>
          <Link href="/ask" className="text-accent hover:underline">
            Ask about past work →
          </Link>
        </div>
      )}
    </div>
  );
}

function StreakBadge({
  count,
  atRisk,
  loggedToday,
  longestStreak,
}: {
  count: number;
  atRisk: boolean;
  loggedToday: boolean;
  longestStreak: number;
}) {
  if (count === 0 && !loggedToday) {
    return (
      <div className="rounded-xl border border-border-soft bg-surface-2 px-4 py-2 text-center">
        <p className="text-2xl font-bold tabular-nums text-muted">—</p>
        <p className="text-[10px] uppercase tracking-wide text-muted">streak</p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border px-4 py-2 text-center transition ${
        loggedToday
          ? "border-emerald-500/40 bg-emerald-500/10 glow"
          : atRisk
            ? "border-amber-500/40 bg-amber-500/10"
            : "border-accent/30 bg-accent-soft"
      }`}
    >
      <p className="text-2xl font-bold tabular-nums">
        {count}
        {loggedToday && <span className="ml-0.5 text-base">🔥</span>}
      </p>
      <p className="text-[10px] uppercase tracking-wide text-muted">
        {atRisk ? "day streak · log today!" : "day streak"}
        {count > 0 && longestStreak > count && (
          <span className="block normal-case text-muted/80">
            best {longestStreak}
          </span>
        )}
      </p>
    </div>
  );
}
