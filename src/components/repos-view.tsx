"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import type { RepoDto } from "@/types/api";
import { AdoBadge } from "@/components/badges";
import { SyncButton } from "@/components/sync-button";

export function ReposView() {
  const [repos, setRepos] = useState<RepoDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setRepos(await api<RepoDto[]>("/api/repos"));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <SyncButton label="Sync from ADO" onSynced={refresh} />
      </div>
      <RepoForm onCreated={refresh} />

      {error && <p className="text-sm text-red-400">{error}</p>}
      {loading && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="skeleton h-32" />
          <div className="skeleton h-32" />
          <div className="skeleton h-32" />
          <div className="skeleton h-32" />
        </div>
      )}

      <div className="stagger grid gap-4 md:grid-cols-2">
        {repos.map((repo) => (
          <Link
            key={repo.id}
            href={`/repos/${repo.id}`}
            className="card card-hover p-5"
          >
            <div className="flex items-center gap-2">
              <h2 className="font-semibold">{repo.name}</h2>
              {repo.source === "AZURE_DEVOPS" && <AdoBadge />}
            </div>
            {repo.description && (
              <p className="mt-1 line-clamp-2 text-sm text-muted">
                {repo.description}
              </p>
            )}
            <div className="mt-4 flex gap-4 text-xs text-muted">
              <span>{repo._count.logs} logs</span>
              <span>{repo._count.workItems} work items</span>
              <span>{repo._count.notes} notes</span>
            </div>
          </Link>
        ))}
      </div>

      {!loading && repos.length === 0 && (
        <div className="card animate-scale-in p-10 text-center">
          <p className="text-sm font-medium">No repos yet</p>
          <p className="mt-1 text-sm text-muted">
            Add a project manually, or sync from Azure DevOps to import your
            org&apos;s projects and git repos.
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
    <div className="card p-4">
      <div className="grid gap-3 md:grid-cols-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Repo name (e.g. hrx-pharmacy)"
          className="input"
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description (optional)"
          className="input"
        />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/org/repo (optional)"
          className="input"
        />
      </div>
      <div className="mt-3 flex items-center justify-between">
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          onClick={submit}
          disabled={submitting || !name.trim()}
          className="btn-primary ml-auto"
        >
          {submitting ? "Adding…" : "Add repo"}
        </button>
      </div>
    </div>
  );
}
