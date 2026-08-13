"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { WeeklyRecapDto } from "@/types/api";

export function WeeklyRecapCard() {
  const [recap, setRecap] = useState<WeeklyRecapDto | null>(null);

  useEffect(() => {
    api<WeeklyRecapDto>("/api/recap").then(setRecap).catch(() => {});
  }, []);

  if (!recap) return <div className="skeleton h-28 rounded-xl" />;

  const iterationLabel = recap.topProject;

  return (
    <section className="card overflow-hidden p-0">
      <div className="bg-gradient-to-r from-violet-500/10 via-accent/5 to-transparent px-5 py-4">
        <h2 className="text-sm font-semibold">This week</h2>
        <p className="mt-1 text-xs text-muted">
          {recap.weekStart} → {recap.weekEnd}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <RecapStat label="Logs" value={recap.logsThisWeek} />
          <RecapStat label="Repos" value={recap.activeRepos} />
          <RecapStat
            label="Streak"
            value={recap.currentStreak}
            sub={`best ${recap.longestStreak}`}
          />
          <RecapStat label="ADO closed" value={recap.adoItemsClosed} />
        </div>
        {iterationLabel && (
          <p className="mt-3 text-xs text-muted">
            Most active project:{" "}
            <span className="text-foreground">{iterationLabel}</span>
          </p>
        )}
      </div>
    </section>
  );
}

function RecapStat({
  label,
  value,
  sub,
}: {
  label: string;
  value: number;
  sub?: string;
}) {
  return (
    <div>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted">{label}</p>
      {sub && <p className="text-[10px] text-muted">{sub}</p>}
    </div>
  );
}
