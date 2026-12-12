"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import { format, subDays, eachDayOfInterval, isSameMonth } from "date-fns";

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

  // Calculate Month labels for columns
  const monthLabels = useMemo(() => {
    const labels: Array<{ index: number; label: string }> = [];
    let lastMonth = -1;

    weeks.forEach((week, wIdx) => {
      const firstDay = week[0]?.dateObj;
      if (firstDay && firstDay.getMonth() !== lastMonth) {
        lastMonth = firstDay.getMonth();
        labels.push({
          index: wIdx,
          label: format(firstDay, "MMM"),
        });
      }
    });

    return labels;
  }, [weeks]);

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
    <section className="card p-5 w-full min-w-0 max-w-full overflow-hidden space-y-4">
      {/* Header with Switcher & Quick Streak Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-soft pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <h2 className="text-sm font-semibold tracking-tight">
            Work Contribution Heatmap
          </h2>
          <span className="badge bg-surface-2 text-muted font-mono">
            {totalLogs} entries in {range}d
          </span>
        </div>

        <div className="flex items-center gap-3">
          {(currentStreak > 0 || longestStreak > 0) && (
            <div className="hidden md:flex items-center gap-2 text-xs font-mono text-muted">
              <span>🔥 Streak: <strong className="text-foreground">{currentStreak}d</strong></span>
              <span>· Best: <strong className="text-foreground">{longestStreak}d</strong></span>
            </div>
          )}

          <div className="flex rounded-lg border border-border-soft bg-surface-2 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setRange(90)}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                range === 90 ? "bg-surface text-accent shadow-sm font-semibold" : "text-muted hover:text-foreground"
              }`}
            >
              90 Days
            </button>
            <button
              type="button"
              onClick={() => setRange(365)}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                range === 365 ? "bg-surface text-accent shadow-sm font-semibold" : "text-muted hover:text-foreground"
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
        className="w-full max-w-full overflow-x-auto overflow-y-hidden pb-2 pt-1 scrollbar-thin scroll-smooth"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div className="flex gap-2 min-w-max pr-1">
          {/* Weekday indicators on the left */}
          <div className="flex flex-col gap-1 text-[9px] font-mono text-muted/80 justify-between py-0.5 select-none shrink-0 pr-1">
            <span className="h-3.5 leading-[14px]">Mon</span>
            <span className="h-3.5 leading-[14px]">Wed</span>
            <span className="h-3.5 leading-[14px]">Fri</span>
          </div>

          {/* Weeks Columns with Month Header Overlay */}
          <div className="flex flex-col gap-1">
            {/* Month Labels Strip */}
            <div className="flex text-[10px] font-mono text-muted mb-1 h-3.5">
              {weeks.map((week, wIdx) => {
                const isStartOfMonth =
                  week[0] &&
                  (wIdx === 0 || !isSameMonth(week[0].dateObj, weeks[wIdx - 1]?.[0]?.dateObj));
                return (
                  <div key={wIdx} className="w-[18px] shrink-0 text-left">
                    {isStartOfMonth ? format(week[0].dateObj, "MMM") : ""}
                  </div>
                );
              })}
            </div>

            {/* Calendar Grid */}
            <div className="flex gap-1">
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
        </div>
      </div>

      {/* Footer Details & Legend */}
      <div className="mt-2 flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-muted border-t border-border-soft/60">
        <div className="min-h-[20px] font-mono text-[11px] text-foreground">
          {hoveredDay ? (
            <span>
              <strong>{hoveredDay.count} logs</strong> on{" "}
              {new Date(`${hoveredDay.date}T00:00:00Z`).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
                timeZone: "UTC",
              })}
            </span>
          ) : (
            <span className="text-muted">
              {activeDays} active days · {((activeDays / range) * 100).toFixed(0)}% velocity in {range}d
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
