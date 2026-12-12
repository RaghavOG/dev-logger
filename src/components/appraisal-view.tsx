"use client";

import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api-client";
import { copyToClipboard } from "@/lib/clipboard";
import { useToast } from "@/components/toast-provider";
import type { AppraisalPacket } from "@/server/services/appraisal.service";

export function AppraisalView() {
  const { showToast } = useToast();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState<number>(currentYear);
  const [quarter, setQuarter] = useState<"Q1" | "Q2" | "Q3" | "Q4" | "FULL">("Q1");
  const [packet, setPacket] = useState<AppraisalPacket | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPacket = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api<AppraisalPacket>(`/api/appraisal?year=${year}&quarter=${quarter}`);
      setPacket(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load appraisal packet");
    } finally {
      setLoading(false);
    }
  }, [year, quarter]);

  useEffect(() => {
    fetchPacket();
  }, [fetchPacket]);

  const copyMarkdown = async () => {
    if (!packet) return;
    const ok = await copyToClipboard(packet.markdown);
    if (!ok) {
      showToast("Failed to copy to clipboard", "error");
      return;
    }
    setCopied(true);
    showToast("Appraisal review packet copied as Markdown!", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-8 animate-fade-up print:p-0 print:space-y-4">
      {/* Header & Controls (Hidden on Print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-soft pb-5 print:hidden">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-soft px-3 py-0.5 text-xs text-accent font-semibold mb-1">
            <span>🏆 Performance & Promotion Packet</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            1-Click Appraisal Exporter
          </h1>
          <p className="text-xs text-muted max-w-xl">
            Summarizes your entire quarter or year of work items, merged features, bug fixes, and resolved blockers into a formatted review document.
          </p>
        </div>

        {/* Period Picker & Export Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="h-8 rounded-lg border border-border-soft bg-surface px-2.5 text-xs text-foreground outline-none transition-colors focus:border-accent"
            >
              <option value={currentYear}>{currentYear}</option>
              <option value={currentYear - 1}>{currentYear - 1}</option>
              <option value={currentYear - 2}>{currentYear - 2}</option>
            </select>

            <div className="flex h-8 items-center rounded-lg border border-border-soft bg-surface-2 p-0.5 text-xs">
              {(["Q1", "Q2", "Q3", "Q4", "FULL"] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuarter(q)}
                  className={`h-full rounded-md px-2.5 text-xs font-medium transition-colors ${
                    quarter === q
                      ? "bg-surface text-accent shadow-sm font-semibold"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                fetchPacket();
                showToast("Appraisal data refreshed", "success");
              }}
              disabled={loading}
              className="btn-ghost h-8 px-3 text-xs flex items-center gap-1.5"
              title="Refresh appraisal data"
            >
              <span>{loading ? "Refreshing..." : "↻ Refresh"}</span>
            </button>
            <button
              type="button"
              onClick={copyMarkdown}
              disabled={!packet || loading}
              className="btn-ghost h-8 px-3 text-xs flex items-center gap-1.5"
            >
              {copied ? "Copied! ✓" : "Copy Markdown"}
            </button>
            <a
              href={`/api/appraisal?year=${year}&quarter=${quarter}&format=markdown`}
              download
              className="btn-ghost h-8 px-3 text-xs flex items-center gap-1.5"
            >
              Download .md
            </a>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!packet || loading}
              className="btn-primary h-8 px-3.5 text-xs flex items-center gap-1.5 shadow-sm"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6v-8z" />
              </svg>
              <span>Print / PDF</span>
            </button>
          </div>
        </div>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {loading ? (
        <div className="space-y-6">
          <div className="skeleton h-32 w-full" />
          <div className="grid gap-4 md:grid-cols-4">
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
          </div>
        </div>
      ) : packet ? (
        <div className="space-y-6 print:space-y-4">
          {/* Printable Packet Container */}
          <div className="card p-6 sm:p-8 space-y-6 border-accent/20 print:border-none print:shadow-none print:p-0">
            {/* Header Strip */}
            <div className="border-b border-border-soft pb-5">
              <span className="text-xs font-mono uppercase tracking-wider text-accent font-bold">
                DevLogger Appraisal Packet
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-foreground mt-1">
                {packet.periodLabel} Engineering Review & Accomplishments
              </h2>
              <p className="text-xs text-muted mt-1">
                Verified work summary from {packet.startDate} to {packet.endDate}
              </p>
            </div>

            {/* High-Level Metric Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="panel p-4 space-y-1">
                <span className="text-xs text-muted font-medium">Stories Shipped</span>
                <p className="text-2xl font-bold text-emerald-400">{packet.totals.storiesShipped}</p>
                <span className="text-[10px] text-muted">Feature deliverables</span>
              </div>
              <div className="panel p-4 space-y-1">
                <span className="text-xs text-muted font-medium">Bugs Fixed</span>
                <p className="text-2xl font-bold text-red-400">{packet.totals.bugsFixed}</p>
                <span className="text-[10px] text-muted">Resolved defects</span>
              </div>
              <div className="panel p-4 space-y-1">
                <span className="text-xs text-muted font-medium">Active Repos</span>
                <p className="text-2xl font-bold text-sky-400">{packet.totals.reposImpacted}</p>
                <span className="text-[10px] text-muted">Repositories touched</span>
              </div>
              <div className="panel p-4 space-y-1">
                <span className="text-xs text-muted font-medium">Logged Activities</span>
                <p className="text-2xl font-bold text-accent">{packet.totals.logsCount}</p>
                <span className="text-[10px] text-muted">Milestones recorded</span>
              </div>
            </div>

            {/* Executive Summary Points */}
            <section className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <span>Executive Summary & Impact Narrative</span>
              </h3>
              <ul className="space-y-2 text-xs text-muted leading-relaxed">
                {packet.executiveSummary.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-accent mt-0.5">▪</span>
                    <span className="text-foreground/90">{s}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Project Deliverables Breakdown */}
            <section className="space-y-4 pt-4 border-t border-border-soft">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Repository Deliverables & Milestones
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {packet.projects.map((p) => (
                  <div key={p.name} className="panel p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-accent">{p.name}</span>
                      <span className="tag text-[9px]">{p.logCount} logs</span>
                    </div>

                    {p.completedItems.length > 0 && (
                      <div className="space-y-1 text-xs">
                        <span className="text-[11px] font-semibold text-muted">Completed Stories:</span>
                        <ul className="space-y-0.5 text-foreground/80 pl-2">
                          {p.completedItems.map((item, i) => (
                            <li key={i} className="text-[11px] truncate">
                              ✓ {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {p.recentHighlights.length > 0 && (
                      <div className="space-y-1 text-xs pt-1">
                        <span className="text-[11px] font-semibold text-muted">Key Highlights:</span>
                        <ul className="space-y-0.5 text-muted pl-2">
                          {p.recentHighlights.map((h, i) => (
                            <li key={i} className="text-[11px] truncate">
                              • {h}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Resolved Blockers */}
            {packet.resolvedBlockers.length > 0 && (
              <section className="space-y-3 pt-4 border-t border-border-soft">
                <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Major Blockers & Critical Issues Overcome
                </h3>
                <ul className="space-y-1.5 text-xs text-muted pl-2">
                  {packet.resolvedBlockers.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-emerald-400">✓</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
