"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import type { AdoStatusDto, WorkItemDto, WorkItemStatus } from "@/types/api";
import { AdoBadge, AdoStateBadge, TypeBadge } from "@/components/badges";
import { SyncButton } from "@/components/sync-button";

const COLUMNS: { status: WorkItemStatus; label: string; color: string }[] = [
  { status: "OPEN", label: "Open", color: "border-amber-500/30" },
  { status: "IN_PROGRESS", label: "In progress", color: "border-indigo-500/30" },
  { status: "DONE", label: "Done", color: "border-emerald-500/30" },
];

export function MyWorkView() {
  const [items, setItems] = useState<WorkItemDto[]>([]);
  const [status, setStatus] = useState<AdoStatusDto | null>(null);
  const [project, setProject] = useState("");
  const [iteration, setIteration] = useState("");
  const [activeOnly, setActiveOnly] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (project) params.set("project", project);
      if (iteration) params.set("iteration", iteration);
      if (activeOnly) params.set("active", "true");

      const [itemsData, statusData] = await Promise.all([
        api<WorkItemDto[]>(`/api/ado?${params}`),
        api<AdoStatusDto>("/api/ado?view=status"),
      ]);
      setItems(itemsData);
      setStatus(statusData);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load ADO work items");
    } finally {
      setLoading(false);
    }
  }, [project, iteration, activeOnly]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const byStatus = useMemo(() => {
    const map: Record<WorkItemStatus, WorkItemDto[]> = {
      OPEN: [],
      IN_PROGRESS: [],
      DONE: [],
    };
    for (const item of items) map[item.status].push(item);
    return map;
  }, [items]);

  if (!loading && status && !status.configured) {
    return (
      <div className="card p-10 text-center">
        <p className="text-lg font-medium">Azure DevOps not configured</p>
        <p className="mt-2 text-sm text-muted">
          Set <code className="text-accent">AZURE_DEVOPS_ORG</code> in your
          environment and sign in with Microsoft (or set a PAT).
        </p>
        <Link href="/settings" className="btn-primary mt-4 inline-block">
          Open settings
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="card overflow-hidden p-0">
        <div className="bg-gradient-to-r from-sky-500/10 via-accent/5 to-transparent px-5 py-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <AdoBadge />
                <h1 className="text-xl font-semibold">My Work</h1>
              </div>
              <p className="mt-1 text-sm text-muted">
                {status?.org
                  ? `Work items assigned to you in ${status.org}`
                  : "Your Azure DevOps backlog"}
              </p>
              {status && (
                <p className="mt-2 text-xs text-muted">
                  {status.activeItems} active · {status.totals.workItems} total ·{" "}
                  {status.totals.projects} projects
                  {status.authMethod && (
                    <> · via {status.authMethod === "pat" ? "PAT" : "OAuth"}</>
                  )}
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              {status?.org && (
                <a
                  href={`https://dev.azure.com/${status.org}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost text-xs"
                >
                  Open in Azure DevOps →
                </a>
              )}
              <SyncButton label="Sync from ADO" onSynced={refresh} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={project}
          onChange={(e) => setProject(e.target.value)}
          className="input w-auto min-w-[180px] text-sm"
        >
          <option value="">All projects</option>
          {status?.projects.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={iteration}
          onChange={(e) => setIteration(e.target.value)}
          className="input w-auto min-w-[200px] text-sm"
        >
          <option value="">All sprints</option>
          {status?.currentIteration && (
            <option value={status.currentIteration}>
              Current ({status.currentIteration.split("\\").pop()})
            </option>
          )}
          {status?.iterations
            .filter((i) => i !== status.currentIteration)
            .map((i) => (
              <option key={i} value={i}>
                {i.split("\\").pop()}
              </option>
            ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
            className="rounded border-border-soft"
          />
          Active only
        </label>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {loading && (
        <div className="grid gap-4 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-64" />
          ))}
        </div>
      )}

      {!loading && items.length === 0 && (
        <div className="card p-10 text-center">
          <p className="font-medium">No work items yet</p>
          <p className="mt-2 text-sm text-muted">
            Sync from Azure DevOps to pull bugs, user stories, and tasks assigned
            to you.
          </p>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUMNS.map(({ status: colStatus, label, color }) => (
            <section key={colStatus} className={`card border-t-2 ${color} p-4`}>
              <h2 className="mb-3 flex items-center justify-between text-sm font-semibold">
                {label}
                <span className="badge bg-surface-2 text-muted">
                  {byStatus[colStatus].length}
                </span>
              </h2>
              <div className="flex flex-col gap-3">
                {byStatus[colStatus].map((item) => (
                  <WorkItemCard key={item.id} item={item} />
                ))}
                {byStatus[colStatus].length === 0 && (
                  <p className="py-4 text-center text-xs text-muted">None</p>
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function WorkItemCard({ item }: { item: WorkItemDto }) {
  const iteration = item.iterationPath?.split("\\").pop();

  return (
    <article className="card card-hover p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <TypeBadge type={item.type} />
        {item.externalRef && (
          <span className="font-mono text-xs text-muted">#{item.externalRef}</span>
        )}
        {item.adoState && <AdoStateBadge state={item.adoState} />}
      </div>
      <p className="line-clamp-2 text-sm font-medium">{item.title}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
        {item.projectName && <span>{item.projectName}</span>}
        {iteration && (
          <>
            <span>·</span>
            <span className="truncate" title={item.iterationPath ?? undefined}>
              {iteration}
            </span>
          </>
        )}
        {item.priority != null && (
          <>
            <span>·</span>
            <span>P{item.priority}</span>
          </>
        )}
      </div>
      {item.adoTags && item.adoTags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {item.adoTags.slice(0, 3).map((tag) => (
            <span key={tag} className="badge bg-surface-2 text-[10px] text-muted">
              {tag}
            </span>
          ))}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Link
          href={`/?workItemId=${item.id}`}
          className="btn-primary text-xs"
        >
          Log work
        </Link>
        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="btn-ghost text-xs"
          >
            Open in ADO
          </a>
        )}
      </div>
    </article>
  );
}
