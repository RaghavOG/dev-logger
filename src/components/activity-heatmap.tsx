"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import { format, subDays, eachDayOfInterval } from "date-fns";

interface ActivityDay {
  date: string;
  count: number;
}

interface ActivityHeatmapProps {
  activity: ActivityDay[];
  currentStreak?: number;
  longestStreak?: number;
}

export function ActivityHeatmap({
  activity,
  currentStreak = 0,
  longestStreak = 0,
}: ActivityHeatmapProps) {
  const [range, setRange] = useState<90 | 365>(365);
  const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const activityMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of activity) {
      map.set(a.date.slice(0, 10), a.count);
    }
    return map;
  }, [activity]);

  const days = useMemo(() => {
    const today = new Date();
    const startDate = subDays(today, range - 1);
    const interval = eachDayOfInterval({ start: startDate, end: today });

    return interval.map((d) => {
      const dateStr = format(d, "yyyy-MM-dd");
      const count = activityMap.get(dateStr) ?? 0;
      return {
        date: dateStr,
        dateObj: d,
        count,
        dayOfWeek: d.getDay(), // 0 = Sun, 1 = Mon ...
      };
    });
  }, [range, activityMap]);

  // Auto-scroll to the right (most recent days) when range changes or on mount
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [range, days]);

  // Group into columns (weeks)
  const weeks = useMemo(() => {
    const cols: Array<typeof days> = [];
    let currentWeek: typeof days = [];

    for (const day of days) {
      currentWeek.push(day);
      if (day.dayOfWeek === 6) {
        cols.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) cols.push(currentWeek);
    return cols;
  }, [days]);

  const totalLogs = useMemo(() => {
    return days.reduce((sum, d) => sum + d.count, 0);
  }, [days]);

  const activeDays = useMemo(() => {
    return days.filter((d) => d.count > 0).length;
  }, [days]);

  const getColorClass = (count: number) => {
    if (count === 0) return "bg-surface-2 border border-border-soft/40 hover:border-accent/40";
    if (count === 1) return "bg-emerald-500/30 border border-emerald-500/40 hover:border-emerald-400";
    if (count === 2) return "bg-emerald-500/60 border border-emerald-500/70 hover:border-emerald-300";
    return "bg-emerald-400 border border-emerald-300 shadow-sm shadow-emerald-500/30 hover:scale-110";
  };

  return (
    <section className="card p-5 w-full min-w-0 max-w-full overflow-hidden">
      {/* Header with Switcher */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-soft pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <h2 className="text-sm font-semibold tracking-tight">
            Work Contribution Heatmap
          </h2>
          <span className="badge bg-surface-2 text-muted">
            {totalLogs} entries in {range} days
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border-soft bg-surface-2 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setRange(90)}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                range === 90 ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground"
              }`}
            >
              90 Days
            </button>
            <button
              type="button"
              onClick={() => setRange(365)}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                range === 365 ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground"
              }`}
            >
              365 Days
            </button>
          </div>
        </div>
      </div>

      {/* Grid Container with isolated horizontal scroll */}
      <div
        ref={scrollRef}
        className="w-full max-w-full overflow-x-auto overflow-y-hidden pb-3 pt-1 scrollbar-thin"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div className="flex gap-1 min-w-max pr-1">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1">
              {week.map((day) => (
                <div
                  key={day.date}
                  onMouseEnter={() => setHoveredDay({ date: day.date, count: day.count })}
                  onMouseLeave={() => setHoveredDay(null)}
                  className={`h-3.5 w-3.5 rounded-[3px] transition-all duration-150 cursor-pointer ${getColorClass(
                    day.count
                  )}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Footer Details & Legend */}
      <div className="mt-3 flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-muted border-t border-border-soft/60">
        <div className="min-h-[20px] font-mono text-[11px] text-foreground">
          {hoveredDay ? (
            <span>
              <strong>{hoveredDay.count} logs</strong> on {format(new Date(hoveredDay.date), "EEE, MMM d, yyyy")}
            </span>
          ) : (
            <span className="text-muted">
              {activeDays} active days · {((activeDays / range) * 100).toFixed(0)}% velocity
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <span>Less</span>
          <div className="flex gap-1">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-surface-2 border border-border-soft" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500/30" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500/60" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-400" />
          </div>
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
