"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/toast-provider";
import { ActivityHeatmap } from "@/components/activity-heatmap";
import { WeeklyRecapCard } from "@/components/weekly-recap-card";
import { useEngagement } from "@/components/engagement-provider";
import type { DashboardStatsDto } from "@/types/api";

export function StatsView() {
  const { showToast } = useToast();
  const [stats, setStats] = useState<DashboardStatsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { engagement } = useEngagement();

  const refresh = useCallback(async () => {
    try {
      setIsRefreshing(true);
      setStats(await api<DashboardStatsDto>("/api/stats"));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load stats");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-12 w-1/3" />
        <div className="skeleton h-48 w-full" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="skeleton h-28" />
          <div className="skeleton h-28" />
          <div className="skeleton h-28" />
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return <p className="text-sm text-red-400">{error ?? "No data available."}</p>;
  }

  return (
    <div className="w-full max-w-full space-y-8 animate-fade-up overflow-hidden">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-soft pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Engineering Velocity & Stats</h1>
          <p className="text-sm text-muted">
            Your 365-day contribution calendar, logging streaks, and repository workload analytics.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            refresh();
            showToast("Stats & velocity data refreshed", "success");
          }}
          disabled={isRefreshing}
          className="btn-primary h-8 px-3.5 text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto shrink-0 shadow-sm"
        >
          <span>{isRefreshing ? "Refreshing..." : "↻ Refresh Stats"}</span>
        </button>
      </div>

      {/* Main Full-Width Contribution Heatmap */}
      <ActivityHeatmap
        activity={stats.activityByDay}
        currentStreak={engagement?.streak.currentStreak}
        longestStreak={engagement?.streak.longestStreak}
      />

      {/* Streak & Consistency Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5 space-y-1">
          <span className="text-xs font-medium text-muted">Current Streak</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-foreground">
              {engagement?.streak.currentStreak ?? 0}
            </span>
            <span className="text-xs text-muted">consecutive days</span>
          </div>
          <p className="text-[11px] text-muted">
            {engagement?.streak.loggedToday ? "✓ Logged today" : "Log today to keep your streak"}
          </p>
        </div>

        <div className="card p-5 space-y-1">
          <span className="text-xs font-medium text-muted">Longest Streak</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-foreground">
              {engagement?.streak.longestStreak ?? 0}
            </span>
            <span className="text-xs text-muted">all-time record</span>
          </div>
          <p className="text-[11px] text-muted">Your highest consecutive logging stretch</p>
        </div>

        <div className="card p-5 space-y-1">
          <span className="text-xs font-medium text-muted">Total Recorded Logs</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-accent">{stats.totals.logs}</span>
            <span className="text-xs text-muted">entries</span>
          </div>
          <p className="text-[11px] text-muted">Across {stats.totals.repos} synced repositories</p>
        </div>
      </div>

      {/* Weekly Recap Summary */}
      <WeeklyRecapCard />

      {/* Repositories & Work Items Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 space-y-4">
          <h2 className="text-sm font-semibold">Most Active Repositories</h2>
          <ul className="flex flex-col gap-3">
            {stats.topRepos.map((r) => (
              <li key={r.name} className="flex items-center justify-between text-sm">
                <span className="font-mono text-xs font-semibold">{r.name}</span>
                <span className="tag text-xs">{r.logCount} logs</span>
              </li>
            ))}
            {stats.topRepos.length === 0 && (
              <p className="text-sm text-muted">No repo activity yet.</p>
            )}
          </ul>
        </section>

        <section className="card p-5 space-y-4">
          <h2 className="text-sm font-semibold">Work Items by Category</h2>
          <div className="flex flex-col gap-3">
            <TypeBar label="Bugs" count={stats.workItemsByType.BUG} color="bg-red-400" total={stats.totals.workItems} />
            <TypeBar label="Stories" count={stats.workItemsByType.STORY} color="bg-emerald-400" total={stats.totals.workItems} />
            <TypeBar label="Tasks" count={stats.workItemsByType.TASK} color="bg-sky-400" total={stats.totals.workItems} />
          </div>
        </section>
      </div>
    </div>
  );
}

function TypeBar({
  label,
  count,
  color,
  total,
}: {
  label: string;
  count: number;
  color: string;
  total: number;
}) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted">{label}</span>
        <span className="font-medium">
          {count} ({percent}%)
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
