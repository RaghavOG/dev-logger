"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { SearchHitDto } from "@/types/api";

export function SearchPanel() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHitDto[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setBusy(true);
    try {
      setResults(
        await api<SearchHitDto[]>(`/api/search?q=${encodeURIComponent(q.trim())}&limit=15`)
      );
      setSearched(true);
    } catch {
      setResults([]);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => search(query), 350);
    return () => clearTimeout(timer);
  }, [query, search]);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3-3" strokeLinecap="round" />
        </svg>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search logs, notes, work items…"
          className="input pl-10"
        />
      </div>

      {busy && <div className="skeleton h-16" />}

      {!busy && searched && results.length === 0 && (
        <p className="text-sm text-muted">No matches for &quot;{query}&quot;</p>
      )}

      <ul className="stagger flex flex-col gap-2">
        {results.map((hit) => (
          <li key={`${hit.kind}-${hit.id}`} className="card card-hover p-4">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="badge bg-surface-2 text-muted">{hit.kind}</span>
              {hit.date && <span className="text-xs text-muted">{hit.date}</span>}
              {hit.repoName && (
                <span className="badge bg-accent-soft text-accent">{hit.repoName}</span>
              )}
            </div>
            <p className="text-sm font-medium">{hit.title}</p>
            <p className="mt-1 line-clamp-2 text-xs text-muted">{hit.snippet}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
