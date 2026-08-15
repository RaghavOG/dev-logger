"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/toast-provider";
import type { RepoDto } from "@/types/api";
import { AdoBadge } from "@/components/badges";
import { SyncButton } from "@/components/sync-button";

export function ReposView() {
  const { showToast } = useToast();
  const [repos, setRepos] = useState<RepoDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setIsRefreshing(true);
      setRepos(await api<RepoDto[]>("/api/repos"));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load repos");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const filteredRepos = useMemo(() => {
    if (!searchQuery.trim()) return repos;
    const q = searchQuery.toLowerCase();
    return repos.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q)
    );
  }, [repos, searchQuery]);

  const totalLogs = useMemo(() => repos.reduce((acc, r) => acc + (r._count?.logs || 0), 0), [repos]);
  const totalWork = useMemo(() => repos.reduce((acc, r) => acc + (r._count?.workItems || 0), 0), [repos]);
  const totalNotes = useMemo(() => repos.reduce((acc, r) => acc + (r._count?.notes || 0), 0), [repos]);

  return (
    <div className="flex flex-col gap-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-soft pb-5">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-soft px-3 py-0.5 text-xs text-accent font-semibold mb-1">
            <span>📦 Codebase Context Hub</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Tracked Repositories
          </h1>
          <p className="text-xs text-muted max-w-xl">
            The codebases you contribute to. Each repo collects isolated daily logs, architectural notes, and synced Azure DevOps / GitHub tickets.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              refresh();
              showToast("Repositories refreshed", "success");
            }}
            disabled={isRefreshing}
            className="btn-ghost h-8 px-3 text-xs flex items-center gap-1.5"
            title="Refresh repositories"
          >
            <span>{isRefreshing ? "Refreshing..." : "↻ Refresh"}</span>
          </button>

          <SyncButton label="Sync ADO" onSynced={refresh} />

          <button
            type="button"
            onClick={() => setShowAddForm((o) => !o)}
            className="btn-primary h-8 px-3.5 text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <span>{showAddForm ? "✕ Cancel" : "+ Track New Repo"}</span>
          </button>
        </div>
      </div>

      {/* Aggregate Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card p-4 space-y-1">
          <span className="text-[11px] font-mono uppercase text-muted">Active Repos</span>
          <p className="text-2xl font-bold text-foreground">{repos.length}</p>
        </div>
        <div className="card p-4 space-y-1">
          <span className="text-[11px] font-mono uppercase text-muted">Total Logs</span>
          <p className="text-2xl font-bold text-emerald-400">{totalLogs}</p>
        </div>
        <div className="card p-4 space-y-1">
          <span className="text-[11px] font-mono uppercase text-muted">Work Items</span>
          <p className="text-2xl font-bold text-sky-400">{totalWork}</p>
        </div>
        <div className="card p-4 space-y-1">
          <span className="text-[11px] font-mono uppercase text-muted">Arch Notes</span>
          <p className="text-2xl font-bold text-amber-400">{totalNotes}</p>
        </div>
      </div>

      {/* Expandable Add Repo Form */}
      {showAddForm && (
        <div className="animate-fade-up">
          <RepoForm
            onCreated={() => {
              setShowAddForm(false);
              refresh();
              showToast("Repository registered successfully!", "success");
            }}
          />
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3-3" strokeLinecap="round" />
          </svg>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter repositories by name or description..."
            className="h-8 w-full rounded-lg border border-border-soft bg-surface pl-9 pr-3 text-xs text-foreground placeholder:text-muted outline-none transition-colors focus:border-accent"
          />
        </div>
        <span className="text-xs text-muted font-mono shrink-0">
          {filteredRepos.length} of {repos.length} repos
        </span>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {loading && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="skeleton h-32 rounded-xl" />
          <div className="skeleton h-32 rounded-xl" />
          <div className="skeleton h-32 rounded-xl" />
          <div className="skeleton h-32 rounded-xl" />
        </div>
      )}

      {/* Repos Grid */}
      {!loading && (
        <div className="stagger grid gap-4 md:grid-cols-2">
          {filteredRepos.map((repo) => (
            <Link
              key={repo.id}
              href={`/repos/${repo.id}`}
              className="card card-hover p-5 flex flex-col justify-between space-y-4 border-border-soft hover:border-accent/40 transition-all group"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base group-hover:scale-110 transition-transform">📂</span>
                    <h2 className="font-semibold text-sm text-foreground truncate group-hover:text-accent transition-colors">
                      {repo.name}
                    </h2>
                  </div>
                  {repo.source === "AZURE_DEVOPS" ? (
                    <AdoBadge />
                  ) : (
                    <span className="badge bg-surface-2 text-muted font-mono text-[10px]">
                      CUSTOM
                    </span>
                  )}
                </div>

                {repo.description ? (
                  <p className="line-clamp-2 text-xs text-muted leading-relaxed">
                    {repo.description}
                  </p>
                ) : (
                  <p className="text-xs text-muted/60 italic">No description provided.</p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border-soft/60 pt-3 text-xs text-muted">
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="flex items-center gap-1">
                    <span className="text-emerald-400 font-bold">{repo._count.logs}</span> logs
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <span className="text-sky-400 font-bold">{repo._count.workItems}</span> work
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <span className="text-amber-400 font-bold">{repo._count.notes}</span> notes
                  </span>
                </div>

                <span className="text-[11px] text-accent group-hover:translate-x-0.5 transition-transform font-medium">
                  View →
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {!loading && filteredRepos.length === 0 && (
        <div className="card p-10 text-center space-y-2 border-dashed border-border-soft">
          <div className="text-3xl">📦</div>
          <p className="text-sm font-semibold text-foreground">
            {searchQuery ? "No matching repositories" : "No repos tracked yet"}
          </p>
          <p className="text-xs text-muted max-w-sm mx-auto">
            {searchQuery
              ? `No repos found matching "${searchQuery}". Clear your search.`
              : "Register a repository manually above or sync your organization's Azure DevOps projects."}
          </p>
        </div>
      )}
    </div>
  );
}

function RepoForm({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!name.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await api("/api/repos", {
        method: "POST",
        body: {
          name: name.trim(),
          description: description.trim() || undefined,
          url: url.trim() || undefined,
        },
      });
      setName("");
      setDescription("");
      setUrl("");
      onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create repo");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card p-5 border-accent/30 bg-surface/90 shadow-md space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
          Register New Codebase
        </h3>
        <span className="text-[10px] text-muted font-mono">Manual or Git URL</span>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Repo name (e.g. auth-service)*"
          className="h-8 rounded-lg border border-border-soft bg-surface-2 px-3 text-xs text-foreground outline-none focus:border-accent"
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description (optional)"
          className="h-8 rounded-lg border border-border-soft bg-surface-2 px-3 text-xs text-foreground outline-none focus:border-accent"
        />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/org/repo (optional)"
          className="h-8 rounded-lg border border-border-soft bg-surface-2 px-3 text-xs text-foreground outline-none focus:border-accent"
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={submit}
            disabled={submitting || !name.trim()}
            className="btn-primary h-8 px-4 text-xs font-semibold shadow-sm"
          >
            {submitting ? "Saving..." : "Save Repository"}
          </button>
        </div>
      </div>
    </div>
  );
}
