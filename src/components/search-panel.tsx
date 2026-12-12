"use client";

import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import { api } from "@/lib/api-client";
import type { SearchHitDto } from "@/types/api";

const SARCASTIC_LOADING_MESSAGES = [
  "Rummaging through the code you promised you'd refactor later...",
  "Searching 1536-dimensional space so you don't have to use git blame...",
  "Consulting the collective memory before someone asks 'who broke main?'...",
  "Scanning through past bugfixes that were definitely 'temporary workarounds'...",
  "Waking up the vector database embeddings...",
  "Calculating cosine similarity between your query and last Friday's panic...",
  "Deciphering commit messages like 'fixed stuff' and 'asdf'...",
];

const QUICK_SEARCH_PILLS = [
  { label: "bugfix", icon: "🐛", desc: "Resolved defects & patches" },
  { label: "auth-service", icon: "🔐", desc: "Authentication & tokens" },
  { label: "redis timeout", icon: "⚡", desc: "Caching & latency" },
  { label: "performance", icon: "🚀", desc: "Optimization & benchmarks" },
  { label: "refactor", icon: "🧹", desc: "Code quality & cleanups" },
  { label: "migration", icon: "📦", desc: "DB & schema changes" },
];

export function SearchPanel() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHitDto[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [kindFilter, setKindFilter] = useState<string>("ALL");
  const [sarcasticQuote, setSarcasticQuote] = useState(SARCASTIC_LOADING_MESSAGES[0]);
  const searchSeqRef = useRef(0);

  const search = useCallback(async (q: string) => {
    const seq = ++searchSeqRef.current;
    if (!q.trim()) {
      setResults([]);
      setSearched(false);
      setBusy(false);
      return;
    }
    setBusy(true);
    // Pick random sarcastic quote
    const randomIdx = Math.floor(Math.random() * SARCASTIC_LOADING_MESSAGES.length);
    setSarcasticQuote(SARCASTIC_LOADING_MESSAGES[randomIdx]);

    try {
      const hits = await api<SearchHitDto[]>(
        `/api/search?q=${encodeURIComponent(q.trim())}&limit=20`
      );
      if (seq !== searchSeqRef.current) return;
      setResults(hits);
      setSearched(true);
    } catch {
      if (seq !== searchSeqRef.current) return;
      setResults([]);
    } finally {
      if (seq === searchSeqRef.current) {
        setBusy(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => search(query), 300);
    return () => clearTimeout(timer);
  }, [query, search]);

  const filteredResults = useMemo(() => {
    if (kindFilter === "ALL") return results;
    return results.filter((r) => r.kind.toLowerCase() === kindFilter.toLowerCase());
  }, [results, kindFilter]);

  const counts = useMemo(() => {
    const logCount = results.filter((r) => r.kind.toLowerCase() === "log").length;
    const noteCount = results.filter((r) => r.kind.toLowerCase() === "note").length;
    const workCount = results.filter((r) => r.kind.toLowerCase() === "workitem").length;
    return { all: results.length, log: logCount, note: noteCount, work: workCount };
  }, [results]);

  return (
    <div className="w-full space-y-6 animate-fade-up">
      {/* Search Input Bar with Command Aesthetic */}
      <div className="card p-2 bg-surface/90 shadow-lg border-accent/20 backdrop-blur-sm">
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-3.5 flex items-center text-accent">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="h-4 w-4"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3-3" strokeLinecap="round" />
            </svg>
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search across work logs, architectural notes, tickets & PRs..."
            className="w-full bg-transparent pl-10 pr-10 py-2 text-sm text-foreground placeholder:text-muted/70 outline-none font-medium"
            autoFocus
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 rounded p-1 text-xs text-muted hover:bg-surface-2 hover:text-foreground transition-colors"
              title="Clear search"
            >
              ✕
            </button>
          ) : (
            <div className="absolute right-3 hidden sm:flex items-center gap-1">
              <kbd className="rounded border border-border-soft bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono text-muted">
                ⌘K
              </kbd>
            </div>
          )}
        </div>
      </div>

      {/* Suggested Quick Search Cards when empty */}
      {!searched && results.length === 0 && !busy && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-muted">
              Suggested Context Filters
            </span>
            <span className="text-[11px] text-muted">pgvector cosine similarity</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {QUICK_SEARCH_PILLS.map((pill) => (
              <button
                key={pill.label}
                type="button"
                onClick={() => setQuery(pill.label)}
                className="card card-hover p-3 text-left flex items-start gap-3 transition-all group border-border-soft hover:border-accent/40"
              >
                <span className="text-lg shrink-0 p-1 rounded-lg bg-surface-2 group-hover:scale-110 transition-transform">
                  {pill.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground group-hover:text-accent transition-colors">
                    {pill.label}
                  </p>
                  <p className="text-[11px] text-muted truncate">{pill.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sarcastic Loading State */}
      {busy && (
        <div className="card p-8 border-dashed border-accent/30 bg-surface/50 text-center space-y-3 animate-fade-up">
          <div className="flex justify-center items-center gap-1.5">
            <span className="typing-dot bg-accent" />
            <span className="typing-dot bg-accent-2" />
            <span className="typing-dot bg-accent" />
          </div>
          <p className="text-xs font-mono text-accent italic max-w-md mx-auto">
            &ldquo;{sarcasticQuote}&rdquo;
          </p>
          <div className="space-y-2 pt-2 max-w-xl mx-auto opacity-40">
            <div className="skeleton h-12 w-full rounded-lg" />
            <div className="skeleton h-12 w-full rounded-lg" />
          </div>
        </div>
      )}

      {/* Kind Filter Tabs & Match Counter */}
      {!busy && results.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-soft pb-3">
          <div className="flex rounded-lg border border-border-soft bg-surface-2 p-0.5 text-xs">
            {[
              { id: "ALL", label: `All (${counts.all})` },
              { id: "LOG", label: `Logs (${counts.log})` },
              { id: "NOTE", label: `Notes (${counts.note})` },
              { id: "WORKITEM", label: `Tickets (${counts.work})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  kindFilter === tab.id
                    ? "bg-surface text-accent shadow-sm font-semibold"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-muted font-mono self-end sm:self-auto">
            Found <span className="text-foreground font-bold">{filteredResults.length}</span> matches for &ldquo;{query}&rdquo;
          </span>
        </div>
      )}

      {/* Empty State */}
      {!busy && searched && results.length === 0 && (
        <div className="card p-10 text-center space-y-2 border-dashed border-border-soft">
          <div className="text-3xl">🏜️</div>
          <h3 className="font-semibold text-foreground text-sm">Zero matches in institutional memory</h3>
          <p className="text-xs text-muted max-w-sm mx-auto">
            No work logs, architectural notes, or tickets matched &ldquo;{query}&rdquo;. Check spelling or try broader terms like &ldquo;auth&rdquo; or &ldquo;refactor&rdquo;.
          </p>
        </div>
      )}

      {/* Results List */}
      {!busy && filteredResults.length > 0 && (
        <ul className="stagger flex flex-col gap-3">
          {filteredResults.map((hit) => {
            const isLog = hit.kind.toLowerCase() === "log";
            const isNote = hit.kind.toLowerCase() === "note";
            const isWork = hit.kind.toLowerCase() === "workitem";

            return (
              <li
                key={`${hit.kind}-${hit.id}`}
                className="card card-hover p-4 space-y-2 border-border-soft hover:border-accent/40 transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`badge text-[10px] font-mono uppercase font-semibold ${
                        isLog
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : isNote
                          ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                          : "bg-sky-500/10 text-sky-400 border border-sky-500/20"
                      }`}
                    >
                      {hit.kind}
                    </span>

                    {hit.repoName && (
                      <span className="badge bg-surface-2 font-mono text-[11px] text-accent">
                        {hit.repoName}
                      </span>
                    )}
                  </div>

                  {hit.date && (
                    <span className="text-[11px] font-mono text-muted">{hit.date}</span>
                  )}
                </div>

                <h4 className="text-sm font-semibold text-foreground leading-snug">
                  {hit.title}
                </h4>

                <p className="text-xs text-muted/90 leading-relaxed font-sans line-clamp-3">
                  {hit.snippet}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

