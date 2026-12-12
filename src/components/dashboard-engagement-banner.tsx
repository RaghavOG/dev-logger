"use client";

import Link from "next/link";
import { useEngagement } from "@/components/engagement-provider";

/** Compact CTA on dashboard when user hasn't logged today. */
export function DashboardEngagementBanner() {
  const { engagement, loading } = useEngagement();

  if (loading || !engagement || engagement.streak.loggedToday) return null;

  const { streak } = engagement;

  return (
    <Link
      href="/today"
      className={`card card-hover flex items-center justify-between gap-4 p-4 transition ${
        streak.streakAtRisk
          ? "border-amber-500/30 bg-amber-500/5"
          : "border-accent/20 bg-accent-soft/30"
      }`}
    >
      <div>
        <p className="text-sm font-medium">
          {streak.streakAtRisk
            ? `Your ${streak.currentStreak}-day streak ends tonight`
            : "Haven't logged today yet"}
        </p>
        <p className="mt-0.5 text-xs text-muted">
          {streak.streakAtRisk
            ? "One quick entry keeps the momentum going."
            : "Capture what you worked on — it takes 30 seconds."}
        </p>
      </div>
      <span className="btn-primary shrink-0 text-sm">Log now</span>
    </Link>
  );
}
