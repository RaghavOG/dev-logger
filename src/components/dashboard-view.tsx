"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { DashboardEngagementBanner } from "@/components/dashboard-engagement-banner";
import { WeeklyRecapCard } from "@/components/weekly-recap-card";
import { StandupCard } from "@/components/standup-card";
import type { DashboardStatsDto } from "@/types/api";

export function DashboardView() {
  const [stats, setStats] = useState<DashboardStatsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setStats(await api<DashboardStatsDto>("/api/stats"));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="skeleton h-24" />
        ))}
      </div>
    );
  }

  if (error || !stats) {
    return <p className="text-sm text-red-400">{error ?? "No data"}</p>;
  }

  const maxActivity = Math.max(...stats.activityByDay.map((d) => d.count), 1);

  return (
    <div className="flex flex-col gap-6">
      <DashboardEngagementBanner />

      {/* Quick link banner to detailed Stats & Heatmap */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 card p-4 bg-surface/80 border-border-soft hover:border-accent/40 transition-all">
        <div className="flex items-center gap-3">
          <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              365-Day Contribution Heatmap & Velocity
            </h3>
            <p className="text-xs text-muted">
              View your interactive activity grid, streaks, and repository breakdown.
            </p>
          </div>
        </div>
        <Link
          href="/stats"
          className="btn-secondary py-1.5 px-3 text-xs shrink-0 flex items-center gap-1.5 hover:text-accent"
        >
          <span>Open Full Heatmap</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
            <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>

      <WeeklyRecapCard />

      <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Log entries" value={stats.totals.logs} href="/today" />
        <StatCard label="Repos" value={stats.totals.repos} href="/repos" />
        <StatCard
          label="Work items"
          value={stats.totals.workItems}
          sub={`${stats.totals.openWorkItems} open · ${stats.totals.doneWorkItems} done`}
          href="/work"
        />
        <StatCard label="Notes" value={stats.totals.notes} href="/repos" />
      </div>

      <StandupCard />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Activity (last 30 days)</h2>
            <Link href="/stats" className="text-xs text-accent hover:underline">
              View full year →
            </Link>
          </div>
          {stats.activityByDay.length === 0 ? (
            <p className="text-sm text-muted">No activity yet.</p>
          ) : (
            <div className="flex h-32 items-end gap-1">
              {[...stats.activityByDay].slice(0, 30).reverse().map((d) => (
                <div
                  key={d.date}
                  className="group relative flex-1"
                  title={`${d.date}: ${d.count} entries`}
                >
                  <div
                    className="w-full rounded-t bg-gradient-to-t from-accent/80 to-accent/30 transition-all duration-300 group-hover:from-accent group-hover:to-accent/50"
                    style={{ height: `${(d.count / maxActivity) * 100}%`, minHeight: d.count ? 4 : 0 }}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="mb-4 text-sm font-semibold">Work items by type</h2>
          <div className="flex flex-col gap-3">
            <TypeBar label="Bugs" count={stats.workItemsByType.BUG} color="bg-red-400" total={stats.totals.workItems} />
            <TypeBar label="Stories" count={stats.workItemsByType.STORY} color="bg-emerald-400" total={stats.totals.workItems} />
            <TypeBar label="Tasks" count={stats.workItemsByType.TASK} color="bg-sky-400" total={stats.totals.workItems} />
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 text-sm font-semibold">Recent logs</h2>
          <ul className="stagger flex flex-col gap-3">
            {stats.recentLogs.map((log) => (
              <li key={log.id} className="border-b border-border-soft pb-3 last:border-0 last:pb-0">
                <div className="mb-1 flex items-center gap-2 text-xs text-muted">
                  <span>{log.date}</span>
                  {log.repoName && (
                    <span className="badge bg-accent-soft text-accent">{log.repoName}</span>
                  )}
                </div>
                <p className="line-clamp-2 text-sm">{log.content}</p>
              </li>
            ))}
            {stats.recentLogs.length === 0 && (
              <p className="text-sm text-muted">No logs yet. Start on the Today page.</p>
            )}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 text-sm font-semibold">Most active repos</h2>
          <ul className="flex flex-col gap-2">
            {stats.topRepos.map((r) => (
              <li key={r.name} className="flex items-center justify-between text-sm">
                <span>{r.name}</span>
                <span className="text-muted">{r.logCount} logs</span>
              </li>
            ))}
            {stats.topRepos.length === 0 && (
              <p className="text-sm text-muted">Import or add repos to see activity.</p>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  href,
}: {
  label: string;
  value: number;
  sub?: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="card card-hover flex flex-col justify-between p-5 transition-all"
    >
      <span className="text-xs font-medium text-muted">{label}</span>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight">{value}</span>
        {sub && <span className="text-xs text-muted">{sub}</span>}
      </div>
    </Link>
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
