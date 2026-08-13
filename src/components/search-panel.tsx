"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import { api } from "@/lib/api-client";
import type { SearchHitDto } from "@/types/api";

const QUICK_SEARCH_PILLS = [
  "bugfix",
  "auth-service",
  "redis timeout",
  "refactor",
  "performance",
  "migration",
];

export function SearchPanel() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHitDto[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [kindFilter, setKindFilter] = useState<string>("ALL");

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setBusy(true);
    try {
      setResults(
        await api<SearchHitDto[]>(`/api/search?q=${encodeURIComponent(q.trim())}&limit=20`)
      );
      setSearched(true);
    } catch {
      setResults([]);
    } finally {
      setBusy(false);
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

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      {/* Search Input Bar */}
      <div className="relative">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3-3" strokeLinecap="round" />
        </svg>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Semantic search across logs, notes, and imported work items…"
          className="input pl-10 pr-9 text-sm"
          autoFocus
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-foreground"
          >
            ✕
          </button>
        )}
      </div>

      {/* Suggested Quick Search Chips */}
      {!searched && results.length === 0 && (
        <div className="space-y-2">
          <span className="text-[11px] font-mono text-muted uppercase tracking-wider">Quick Suggestions:</span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SEARCH_PILLS.map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => setQuery(pill)}
                className="rounded-lg border border-border-soft bg-surface-2/60 px-2.5 py-1 text-xs text-muted hover:border-accent/40 hover:text-accent transition-colors"
              >
                🔍 {pill}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Kind Filter Tabs when results exist */}
      {results.length > 0 && (
        <div className="flex items-center justify-between gap-2 border-b border-border-soft pb-2">
          <div className="flex rounded-lg border border-border-soft bg-surface-2 p-0.5 text-xs">
            {["ALL", "LOG", "NOTE", "WORKITEM"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`rounded-md px-2.5 py-0.5 font-medium transition-colors ${
                  kindFilter === k ? "bg-surface text-accent shadow-sm font-semibold" : "text-muted hover:text-foreground"
                }`}
              >
                {k === "ALL" ? `All (${results.length})` : k}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted font-mono">{filteredResults.length} matched</span>
        </div>
      )}

      {busy && (
        <div className="space-y-2">
          <div className="skeleton h-16 w-full" />
          <div className="skeleton h-16 w-full" />
        </div>
      )}

      {!busy && searched && results.length === 0 && (
        <div className="card p-8 text-center text-xs text-muted space-y-1">
          <p className="font-semibold text-foreground text-sm">No results found</p>
          <p>Try searching for a different keyword, tag name, or ticket number.</p>
        </div>
      )}

      <ul className="stagger flex flex-col gap-2.5">
        {filteredResults.map((hit) => (
          <li key={`${hit.kind}-${hit.id}`} className="card card-hover p-4 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="tag text-[10px] font-mono font-bold text-accent">{hit.kind}</span>
                {hit.repoName && (
                  <span className="badge bg-surface-2 text-muted">{hit.repoName}</span>
                )}
              </div>
              {hit.date && <span className="text-[11px] font-mono text-muted">{hit.date}</span>}
            </div>
            <p className="text-xs font-semibold text-foreground leading-snug">{hit.title}</p>
            <p className="text-xs text-muted leading-relaxed line-clamp-2">{hit.snippet}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
