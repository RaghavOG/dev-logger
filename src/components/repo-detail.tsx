"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import { api } from "@/lib/api-client";
import { safeHttpUrl } from "@/lib/url";
import type {
  LogDto,
  NoteDto,
  RepoDto,
  WorkItemDto,
  WorkItemStatus,
  WorkItemType,
} from "@/types/api";
import { StatusBadge, TagBadge, TypeBadge, AdoBadge, AdoStateBadge } from "@/components/badges";

type Tab = "logs" | "work-items" | "notes" | "wiki";

interface RepoDocDto {
  id: string;
  kind: "WIKI" | "FLOW";
  title: string;
  content: string;
  updatedAt: string;
}

export function RepoDetail({ repoId }: { repoId: string }) {
  const router = useRouter();
  const [repo, setRepo] = useState<RepoDto | null>(null);
  const [logs, setLogs] = useState<LogDto[]>([]);
  const [items, setItems] = useState<WorkItemDto[]>([]);
  const [notes, setNotes] = useState<NoteDto[]>([]);
  const [tab, setTab] = useState<Tab>("logs");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [repoData, logsData, itemsData, notesData] = await Promise.all([
        api<RepoDto>(`/api/repos/${repoId}`),
        api<LogDto[]>(`/api/logs?repoId=${repoId}`),
        api<WorkItemDto[]>(`/api/work-items?repoId=${repoId}`),
        api<NoteDto[]>(`/api/notes?repoId=${repoId}`),
      ]);
      setRepo(repoData);
      setLogs(logsData);
      setItems(itemsData);
      setNotes(notesData);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load repo");
    } finally {
      setLoading(false);
    }
  }, [repoId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (loading)
    return (
      <div className="flex flex-col gap-4">
        <div className="skeleton h-10 w-1/3" />
        <div className="skeleton h-8 w-2/3" />
        <div className="skeleton h-40" />
      </div>
    );
  if (error || !repo)
    return <p className="text-sm text-red-400">{error ?? "Repo not found"}</p>;

  const tabs: { id: Tab; label: string }[] = [
    { id: "logs", label: `Logs (${logs.length})` },
    { id: "work-items", label: `Work items (${items.length})` },
    { id: "notes", label: `Notes (${notes.length})` },
    { id: "wiki", label: "Wiki & FLOW.md" },
  ];

  return (
    <div>
      <div className="mb-1 flex items-center gap-3">
        <Link href="/repos" className="text-sm text-muted hover:text-foreground">
          ← Repos
        </Link>
      </div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{repo.name}</h1>
          {repo.description && (
            <p className="mt-1 text-sm text-muted">{repo.description}</p>
          )}
          {safeHttpUrl(repo.url) && (
            <a
              href={safeHttpUrl(repo.url)!}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-xs text-accent hover:underline"
            >
              {repo.url}
            </a>
          )}
        </div>
        <button
          onClick={async () => {
            if (!confirm(`Delete repo "${repo.name}"? Logs and notes keep existing but lose the repo link.`))
              return;
            try {
              await api(`/api/repos/${repoId}`, { method: "DELETE" });
              router.push("/repos");
            } catch (e) {
              setError(e instanceof Error ? e.message : "Failed to delete repo");
            }
          }}
          className="btn-ghost text-red-400 hover:border-red-400"
        >
          Delete
        </button>
      </div>

      <div className="mb-6 flex gap-1 border-b border-border-soft">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`border-b-2 px-4 py-2 text-sm transition-all duration-200 ${
              tab === id
                ? "border-accent font-medium text-accent"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div key={tab} className="animate-fade-up">
        {tab === "logs" && <RepoLogs logs={logs} />}
        {tab === "work-items" && (
          <RepoWorkItems repoId={repoId} items={items} onChanged={refresh} />
        )}
        {tab === "notes" && (
          <RepoNotes repoId={repoId} notes={notes} onChanged={refresh} />
        )}
        {tab === "wiki" && <RepoWikiPanel repoId={repoId} />}
      </div>
    </div>
  );
}

function RepoLogs({ logs }: { logs: LogDto[] }) {
  if (logs.length === 0)
    return (
      <p className="text-sm text-muted">
        No logs for this repo yet. Add them from the Daily log page.
      </p>
    );
  return (
    <div className="stagger flex flex-col gap-3">
      {logs.map((log) => (
        <article key={log.id} className="card card-hover p-4">
          <div className="mb-2 text-xs font-medium text-muted">
            {format(parseISO(log.date.slice(0, 10)), "MMM d, yyyy")}
          </div>
          <p className="whitespace-pre-wrap text-sm">{log.content}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {log.workItem && (
              <>
                <TypeBadge type={log.workItem.type} />
                <span className="text-xs text-muted">{log.workItem.title}</span>
              </>
            )}
            {log.tags.map((t) => (
              <TagBadge key={t} tag={t} />
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

function RepoWorkItems({
  repoId,
  items,
  onChanged,
}: {
  repoId: string;
  items: WorkItemDto[];
  onChanged: () => void;
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<WorkItemType>("TASK");
  const [externalRef, setExternalRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const create = async () => {
    if (!title.trim()) return;
    setBusy(true);
    setActionError(null);
    try {
      await api("/api/work-items", {
        method: "POST",
        body: {
          title: title.trim(),
          type,
          repoId,
          externalRef: externalRef.trim() || undefined,
        },
      });
      setTitle("");
      setExternalRef("");
      onChanged();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Failed to create work item");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (id: string, status: WorkItemStatus) => {
    setActionError(null);
    try {
      await api(`/api/work-items/${id}`, { method: "PATCH", body: { status } });
      onChanged();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Failed to update status");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {actionError && <p className="text-xs text-red-400">{actionError}</p>}
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <select
          value={type}
          onChange={(e) => setType(e.target.value as WorkItemType)}
          className="input w-28"
        >
          <option value="BUG">Bug</option>
          <option value="STORY">Story</option>
          <option value="TASK">Task</option>
        </select>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (e.g. Fix invoice pagination)"
          className="input flex-1"
        />
        <input
          value={externalRef}
          onChange={(e) => setExternalRef(e.target.value)}
          placeholder="Ticket ref (optional)"
          className="input w-40"
        />
        <button onClick={create} disabled={busy || !title.trim()} className="btn-primary">
          Add
        </button>
      </div>

      {items.length === 0 && (
        <p className="text-sm text-muted">No work items in this repo yet.</p>
      )}

      {items.map((item) => (
        <div key={item.id} className="card card-hover flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <TypeBadge type={item.type} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-medium">{item.title}</p>
                {item.source === "AZURE_DEVOPS" && <AdoBadge />}
              </div>
              {item.externalRef && (
                <p className="font-mono text-xs text-muted">#{item.externalRef}</p>
              )}
              {item.adoState && (
                <div className="mt-1">
                  <AdoStateBadge state={item.adoState} />
                </div>
              )}
              {(item.projectName || item.iterationPath) && (
                <p className="mt-1 text-xs text-muted">
                  {item.projectName}
                  {item.iterationPath && (
                    <> · {item.iterationPath.split("\\").pop()}</>
                  )}
                </p>
              )}
              {item.description && (
                <p className="mt-1 line-clamp-2 text-xs text-muted">
                  {item.description}
                </p>
              )}
              {safeHttpUrl(item.url) && (
                <a
                  href={safeHttpUrl(item.url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-xs text-accent hover:underline"
                >
                  Open in Azure DevOps
                </a>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <StatusBadge status={item.status} />
            <select
              value={item.status}
              onChange={(e) => setStatus(item.id, e.target.value as WorkItemStatus)}
              className="input w-36"
            >
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="DONE">Done</option>
            </select>
            <button
              onClick={async () => {
                setActionError(null);
                try {
                  await api(`/api/work-items/${item.id}`, { method: "DELETE" });
                  onChanged();
                } catch (e) {
                  setActionError(e instanceof Error ? e.message : "Failed to delete work item");
                }
              }}
              className="text-xs text-muted hover:text-red-400"
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function RepoNotes({
  repoId,
  notes,
  onChanged,
}: {
  repoId: string;
  notes: NoteDto[];
  onChanged: () => void;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [busy, setBusy] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const create = async () => {
    if (!title.trim() || !content.trim()) return;
    setBusy(true);
    setNoteError(null);
    try {
      await api("/api/notes", {
        method: "POST",
        body: {
          title: title.trim(),
          content: content.trim(),
          repoId,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        },
      });
      setTitle("");
      setContent("");
      setTags("");
      onChanged();
    } catch (e) {
      setNoteError(e instanceof Error ? e.message : "Failed to save note");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {noteError && <p className="text-xs text-red-400">{noteError}</p>}
      <div className="card p-4">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note title (e.g. How deployments work in this repo)"
          className="input mb-3"
        />
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Document anything about this repo: architecture, gotchas, runbooks, decisions…"
          rows={5}
          className="input resize-y"
        />
        <div className="mt-3 flex items-center gap-3">
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="tags, comma, separated"
            className="input flex-1"
          />
          <button
            onClick={create}
            disabled={busy || !title.trim() || !content.trim()}
            className="btn-primary"
          >
            {busy ? "Saving…" : "Save note"}
          </button>
        </div>
      </div>

      {notes.length === 0 && (
        <p className="text-sm text-muted">No notes for this repo yet.</p>
      )}

      {notes.map((note) => (
        <article key={note.id} className="card card-hover p-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setExpanded(expanded === note.id ? null : note.id)}
              className="text-left text-sm font-semibold hover:text-accent"
            >
              {note.title}
            </button>
            <button
              onClick={async () => {
                setNoteError(null);
                try {
                  await api(`/api/notes/${note.id}`, { method: "DELETE" });
                  onChanged();
                } catch (e) {
                  setNoteError(e instanceof Error ? e.message : "Failed to delete note");
                }
              }}
              className="text-xs text-muted hover:text-red-400"
            >
              Delete
            </button>
          </div>
          <p
            className={`mt-2 whitespace-pre-wrap text-sm text-muted ${
              expanded === note.id ? "" : "line-clamp-3"
            }`}
          >
            {note.content}
          </p>
          {note.tags.length > 0 && (
            <div className="mt-2 flex gap-2">
              {note.tags.map((t) => (
                <TagBadge key={t} tag={t} />
              ))}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

function RepoWikiPanel({ repoId }: { repoId: string }) {
  const [docs, setDocs] = useState<RepoDocDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<"WIKI" | "FLOW" | null>(null);
  const [topic, setTopic] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadDocs = useCallback(async () => {
    try {
      setDocs(await api<RepoDocDto[]>(`/api/repos/${repoId}/wiki`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load docs");
    } finally {
      setLoading(false);
    }
  }, [repoId]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const generate = async (kind: "WIKI" | "FLOW") => {
    setGenerating(kind);
    setError(null);
    try {
      const created = await api<RepoDocDto>(`/api/repos/${repoId}/wiki`, {
        method: "POST",
        body: { kind, topic: topic.trim() || undefined },
      });
      setDocs((prev) => [created, ...prev]);
      setTopic("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate document");
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Optional focus topic (e.g. Auth flow, Token refresh, API pipeline)"
          className="input flex-1 min-w-[220px]"
        />
        <button
          onClick={() => generate("WIKI")}
          disabled={generating !== null}
          className="btn-primary text-xs"
        >
          {generating === "WIKI" ? "Generating Wiki…" : "Generate Repo Wiki"}
        </button>
        <button
          onClick={() => generate("FLOW")}
          disabled={generating !== null}
          className="btn-ghost text-xs"
        >
          {generating === "FLOW" ? "Generating FLOW.md…" : "Generate FLOW.md"}
        </button>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}
      {loading && <div className="skeleton h-32 rounded-xl" />}
      {!loading && docs.length === 0 && (
        <p className="text-sm text-muted">
          No generated Wiki or FLOW.md documents yet. Click above to synthesize architecture docs from this repo&apos;s logs, notes, and work items.
        </p>
      )}

      {docs.map((doc) => (
        <article key={doc.id} className="card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft pb-2">
            <div className="flex items-center gap-2">
              <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                {doc.kind}
              </span>
              <h3 className="text-sm font-semibold">{doc.title}</h3>
            </div>
            <a
              href={`data:text/markdown;charset=utf-8,${encodeURIComponent(doc.content)}`}
              download={`${doc.title.replace(/[^a-zA-Z0-9._-]+/g, "-")}.md`}
              className="btn-ghost text-xs"
            >
              Download .md
            </a>
          </div>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-surface-2 p-4 font-mono text-xs leading-relaxed text-foreground">
            {doc.content}
          </pre>
        </article>
      ))}
    </div>
  );
}
