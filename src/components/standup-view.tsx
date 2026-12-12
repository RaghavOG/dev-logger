"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import { api } from "@/lib/api-client";
import { copyToClipboard } from "@/lib/clipboard";
import { useToast } from "@/components/toast-provider";
import type { StandupDto } from "@/types/api";

export function StandupView() {
  const { showToast } = useToast();
  const [standup, setStandup] = useState<StandupDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [formatMode, setFormatMode] = useState<"formatted" | "markdown" | "plain">("formatted");
  const [copiedType, setCopiedType] = useState<"plain" | "markdown" | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStandup(await api<StandupDto>("/api/standup"));
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Failed to load standup", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const copyPlain = async () => {
    if (!standup) return;
    const ok = await copyToClipboard(standup.plain);
    if (!ok) {
      showToast("Failed to copy to clipboard", "error");
      return;
    }
    setCopiedType("plain");
    showToast("Plain text standup copied to clipboard!", "success");
    setTimeout(() => setCopiedType(null), 2000);
  };

  const copyMarkdown = async () => {
    if (!standup) return;
    const ok = await copyToClipboard(standup.markdown);
    if (!ok) {
      showToast("Failed to copy to clipboard", "error");
      return;
    }
    setCopiedType("markdown");
    showToast("Markdown standup copied to clipboard!", "success");
    setTimeout(() => setCopiedType(null), 2000);
  };

  // Parse standup markdown into structured sections
  const parsedSections = useMemo(() => {
    if (!standup?.plain) return [];
    const lines = standup.plain.split("\n");
    const sections: Array<{ title: string; items: string[] }> = [];
    let currentTitle = "Summary";
    let currentItems: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (trimmed.endsWith(":") || trimmed.startsWith("#")) {
        if (currentItems.length > 0) {
          sections.push({ title: currentTitle, items: currentItems });
          currentItems = [];
        }
        currentTitle = trimmed.replace(/^#+\s*/, "").replace(/:$/, "");
      } else {
        currentItems.push(trimmed.replace(/^[-•*]\s*/, ""));
      }
    }
    if (currentItems.length > 0) {
      sections.push({ title: currentTitle, items: currentItems });
    }
    return sections;
  }, [standup]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 animate-fade-up">
      {/* Header with Title & Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-soft pb-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-soft px-3 py-0.5 text-xs text-accent font-semibold mb-1">
            <span>⚡ Automated Daily Standup</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Morning Standup Generator</h1>
          <p className="text-xs text-muted">
            Aggregates yesterday&apos;s merged items, today&apos;s active logs, and assigned Azure DevOps tickets.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="btn-ghost h-8 px-3 text-xs flex items-center gap-1.5"
            title="Refresh daily standup"
          >
            <span>{loading ? "Generating..." : "↻ Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Action Buttons Toolbar: Copy Plain, Copy Markdown, Download */}
      {standup && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-border-soft bg-surface-2/40">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyPlain}
              className="btn-primary py-1.5 px-3.5 text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
              </svg>
              <span>{copiedType === "plain" ? "Copied Plain Text! ✓" : "Copy Plain Text"}</span>
            </button>

            <button
              type="button"
              onClick={copyMarkdown}
              className="btn-ghost py-1.5 px-3.5 text-xs font-semibold flex items-center gap-1.5 border border-border-soft bg-surface hover:bg-surface-2"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 text-accent">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <path d="M7 15V9l3 4 3-4v6M17 9v6M14 12h6" />
              </svg>
              <span>{copiedType === "markdown" ? "Copied Markdown! ✓" : "Copy Markdown"}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-border-soft bg-surface p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setFormatMode("formatted")}
                className={`rounded px-2.5 py-1 font-medium transition-colors ${
                  formatMode === "formatted" ? "bg-surface-2 text-accent font-semibold shadow-sm" : "text-muted hover:text-foreground"
                }`}
              >
                Cards
              </button>
              <button
                type="button"
                onClick={() => setFormatMode("markdown")}
                className={`rounded px-2.5 py-1 font-medium transition-colors ${
                  formatMode === "markdown" ? "bg-surface-2 text-accent font-semibold shadow-sm" : "text-muted hover:text-foreground"
                }`}
              >
                Markdown View
              </button>
              <button
                type="button"
                onClick={() => setFormatMode("plain")}
                className={`rounded px-2.5 py-1 font-medium transition-colors ${
                  formatMode === "plain" ? "bg-surface-2 text-accent font-semibold shadow-sm" : "text-muted hover:text-foreground"
                }`}
              >
                Plain View
              </button>
            </div>

            <a
              href="/api/export?format=standup"
              download
              className="btn-ghost py-1.5 px-3 text-xs text-muted hover:text-foreground font-mono flex items-center gap-1 border border-border-soft"
              title="Download standalone Markdown file"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              <span>.md</span>
            </a>
          </div>
        </div>
      )}

      {loading && (
        <div className="space-y-4">
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-16 w-full" />
        </div>
      )}

      {!loading && standup && (
        <>
          {formatMode === "formatted" ? (
            <div className="space-y-4">
              {parsedSections.map((sec, idx) => (
                <div
                  key={idx}
                  className={`card p-5 space-y-2.5 ${
                    sec.title.toLowerCase().includes("yesterday")
                      ? "border-emerald-500/30 bg-emerald-500/5"
                      : sec.title.toLowerCase().includes("today")
                      ? "border-accent/30 bg-accent-soft/10"
                      : "border-border-soft bg-surface-2/30"
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        sec.title.toLowerCase().includes("yesterday")
                          ? "bg-emerald-400"
                          : sec.title.toLowerCase().includes("today")
                          ? "bg-accent animate-pulse"
                          : "bg-muted"
                      }`}
                    />
                    <span>{sec.title}</span>
                  </div>

                  <ul className="space-y-2 text-xs text-foreground pl-1">
                    {sec.items.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-accent mt-0.5">▪</span>
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <div className="card p-5 bg-surface">
              <pre className="whitespace-pre-wrap font-mono text-xs text-foreground leading-relaxed">
                {formatMode === "markdown" ? standup.markdown : standup.plain}
              </pre>
            </div>
          )}
        </>
      )}
    </div>
  );
}
