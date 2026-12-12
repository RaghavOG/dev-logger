"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api-client";
import type { LogDto, RepoDto, WorkItemDto, WorkItemType } from "@/types/api";
import { StatusBadge, TagBadge, TypeBadge, AdoStateBadge } from "@/components/badges";
import { TodayHeader } from "@/components/today-header";
import { AdoWorkItemLinker } from "@/components/ado-work-item-linker";
import { useEngagement } from "@/components/engagement-provider";
import { useToast } from "@/components/toast-provider";
import { MentionAutocomplete } from "@/components/mention-autocomplete";

const today = () => format(new Date(), "yyyy-MM-dd");
const LAST_REPO_KEY = "devlogger-last-repo";

const QUICK_STARTERS = [
  { label: "Fixed a bug", text: "Fixed bug: " },
  { label: "Shipped", text: "Shipped: " },
  { label: "ADO item", text: "Worked on ADO item: " },
  { label: "Code review", text: "Code review: " },
  { label: "Sprint planning", text: "Sprint planning: " },
  { label: "Deployed", text: "Deployed: " },
];

export function DailyLog({ userName }: { userName?: string }) {
  const searchParams = useSearchParams();
  const initialWorkItemId = searchParams.get("workItemId") ?? undefined;
  const { refreshEngagement } = useEngagement();
  const [logs, setLogs] = useState<LogDto[]>([]);
  const [repos, setRepos] = useState<RepoDto[]>([]);
  const [workItems, setWorkItems] = useState<WorkItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [showOlder, setShowOlder] = useState(false);
  const composerRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const [logsData, reposData, itemsData] = await Promise.all([
        api<LogDto[]>("/api/logs"),
        api<RepoDto[]>("/api/repos"),
        api<WorkItemDto[]>("/api/work-items"),
      ]);
      setLogs(logsData);
      setRepos(reposData);
      setWorkItems(itemsData);
      setError(null);
      await refreshEngagement();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [refreshEngagement]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const todayStr = today();
  const { todayLogs, olderGrouped } = useMemo(() => {
    const term = filter.trim().toLowerCase();
    const filtered = term
      ? logs.filter(
          (l) =>
            l.content.toLowerCase().includes(term) ||
            l.tags.some((t) => t.includes(term)) ||
            l.repo?.name.toLowerCase().includes(term)
        )
      : logs;

    const todayLogs = filtered.filter((l) => l.date.slice(0, 10) === todayStr);
    const older = filtered.filter((l) => l.date.slice(0, 10) !== todayStr);

    const byDate = new Map<string, LogDto[]>();
    for (const log of older) {
      const key = log.date.slice(0, 10);
      byDate.set(key, [...(byDate.get(key) ?? []), log]);
    }
    const olderGrouped = [...byDate.entries()].sort((a, b) =>
      b[0].localeCompare(a[0])
    );

    return { todayLogs, olderGrouped };
  }, [logs, filter, todayStr]);

  const scrollToComposer = () => {
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    composerRef.current?.querySelector("textarea")?.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      <TodayHeader userName={userName} onLogClick={scrollToComposer} />

      <div ref={composerRef}>
        <LogComposer
          repos={repos}
          workItems={workItems}
          onCreated={refresh}
          initialWorkItemId={initialWorkItemId}
        />
      </div>

      {logs.length > 3 && (
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter your history…"
          className="input"
        />
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}
      {loading && (
        <div className="flex flex-col gap-3">
          <div className="skeleton h-20" />
          <div className="skeleton h-20" />
        </div>
      )}

      {!loading && logs.length === 0 && (
        <div className="card animate-scale-in p-10 text-center">
          <p className="text-lg font-medium">Your work journal starts here</p>
          <p className="mt-2 text-sm text-muted">
            One line is enough. Log what you did today — bugs, PRs, meetings,
            anything worth remembering.
          </p>
          <p className="mt-4 text-xs text-muted">
            Tip: use the quick starters above, or press{" "}
            <kbd className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">⌘</kbd>
            +
            <kbd className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">Enter</kbd>{" "}
            to save fast.
          </p>
        </div>
      )}

      {!loading && todayLogs.length > 0 && (
        <section className="animate-fade-up">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Today
            <span className="badge bg-emerald-500/15 text-emerald-400">
              {todayLogs.length}
            </span>
          </h2>
          <div className="stagger flex flex-col gap-3">
            {todayLogs.map((log) => (
              <LogCard
                key={log.id}
                log={log}
                onUpdated={refresh}
                onDelete={async () => {
                  try {
                    await api(`/api/logs/${log.id}`, { method: "DELETE" });
                    refresh();
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Failed to delete log");
                  }
                }}
              />
            ))}
          </div>
        </section>
      )}

      {!loading && olderGrouped.length > 0 && (
        <section>
          <button
            onClick={() => setShowOlder((s) => !s)}
            className="mb-3 flex w-full items-center gap-2 text-sm font-semibold text-muted transition hover:text-foreground"
          >
            <span className={`transition ${showOlder ? "rotate-90" : ""}`}>▶</span>
            Earlier ({olderGrouped.reduce((n, [, e]) => n + e.length, 0)} entries)
          </button>
          {showOlder &&
            olderGrouped.map(([date, entries]) => (
              <section key={date} className="mb-6 animate-fade-up">
                <h2 className="mb-3 flex items-center gap-3 text-sm font-semibold text-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  {format(parseISO(date), "EEEE, MMM d, yyyy")}
                  <span className="h-px flex-1 bg-border-soft" />
                </h2>
                <div className="stagger flex flex-col gap-3">
                  {entries.map((log) => (
                    <LogCard
                      key={log.id}
                      log={log}
                      onUpdated={refresh}
                      onDelete={async () => {
                        try {
                          await api(`/api/logs/${log.id}`, { method: "DELETE" });
                          refresh();
                        } catch (e) {
                          setError(e instanceof Error ? e.message : "Failed to delete log");
                        }
                      }}
                    />
                  ))}
                </div>
              </section>
            ))}
        </section>
      )}
    </div>
  );
}

function LogCard({
  log,
  onDelete,
  onUpdated,
}: {
  log: LogDto;
  onDelete: () => void;
  onUpdated: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(log.content);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const save = async () => {
    if (!draft.trim() || draft === log.content) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await api(`/api/logs/${log.id}`, {
        method: "PATCH",
        body: { content: draft.trim() },
      });
      setEditing(false);
      onUpdated();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Failed to update log");
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="card card-hover group p-4">
      {editing ? (
        <div className="flex flex-col gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            className="input resize-y text-sm"
            autoFocus
          />
          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={saving || !draft.trim()}
              className="btn-primary text-xs"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <button
              onClick={() => {
                setDraft(log.content);
                setEditing(false);
              }}
              className="btn-ghost text-xs"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{log.content}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {log.repo && (
          <span className="badge bg-accent-soft text-accent">{log.repo.name}</span>
        )}
        {log.workItem && (
          <>
            <TypeBadge type={log.workItem.type} />
            <span className="max-w-60 truncate text-xs text-muted">
              {log.workItem.title}
            </span>
            <StatusBadge status={log.workItem.status} />
          </>
        )}
        {log.tags.map((tag) => (
          <TagBadge key={tag} tag={tag} />
        ))}
        {!editing && (
          <>
            <button
              onClick={() => setEditing(true)}
              className="ml-auto text-xs text-muted opacity-0 transition hover:text-accent group-hover:opacity-100"
            >
              Edit
            </button>
            <button
              onClick={onDelete}
              className="text-xs text-muted opacity-0 transition hover:text-red-400 group-hover:opacity-100"
            >
              Delete
            </button>
          </>
        )}
      </div>
    </article>
  );
}

function LogComposer({
  repos,
  workItems,
  onCreated,
  initialWorkItemId,
}: {
  repos: RepoDto[];
  workItems: WorkItemDto[];
  onCreated: () => void;
  initialWorkItemId?: string;
}) {
  const { showToast } = useToast();
  const { engagement, refreshEngagement } = useEngagement();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [content, setContent] = useState("");
  const [date, setDate] = useState(today());
  const [repoId, setRepoId] = useState("");
  const [workItemId, setWorkItemId] = useState(initialWorkItemId ?? "");
  const [tags, setTags] = useState("");
  const [newItemTitle, setNewItemTitle] = useState("");
  const [newItemType, setNewItemType] = useState<WorkItemType>("TASK");
  const [creatingItem, setCreatingItem] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(Boolean(initialWorkItemId));

  // Auto-restore draft from localStorage
  useEffect(() => {
    const draft = localStorage.getItem("devlogger-log-draft");
    if (draft && !content) setContent(draft);
  }, []);

  // Auto-save draft on change
  useEffect(() => {
    if (content) {
      localStorage.setItem("devlogger-log-draft", content);
    } else {
      localStorage.removeItem("devlogger-log-draft");
    }
  }, [content]);

  useEffect(() => {
    const saved = localStorage.getItem(LAST_REPO_KEY);
    if (saved && repos.some((r) => r.id === saved)) setRepoId(saved);
    textareaRef.current?.focus();
  }, [repos]);

  useEffect(() => {
    if (!initialWorkItemId) return;
    const item = workItems.find((w) => w.id === initialWorkItemId);
    if (item) {
      setWorkItemId(item.id);
      if (item.repoId) setRepoId(item.repoId);
      setShowAdvanced(true);
      const ref = item.externalRef ? `#${item.externalRef}` : "";
      const prefix = `Worked on ${ref} ${item.title}`.trim();
      setContent((c) => (c ? c : `${prefix}: `));
      textareaRef.current?.focus();
    }
  }, [initialWorkItemId, workItems]);

  useEffect(() => {
    setDate(today());
  }, []);

  const repoItems = workItems.filter((w) => !repoId || w.repoId === repoId);
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  const setRelativeDate = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    setDate(format(d, "yyyy-MM-dd"));
  };

  const applyStarter = (text: string) => {
    setContent((c) => (c ? c : text));
    textareaRef.current?.focus();
  };

  const submit = async () => {
    if (!content.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      let itemId = workItemId;
      if (creatingItem && newItemTitle.trim()) {
        const item = await api<WorkItemDto>("/api/work-items", {
          method: "POST",
          body: {
            title: newItemTitle.trim(),
            type: newItemType,
            repoId: repoId || undefined,
          },
        });
        itemId = item.id;
      }
      await api("/api/logs", {
        method: "POST",
        body: {
          content: content.trim(),
          date,
          repoId: repoId || undefined,
          workItemId: itemId || undefined,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        },
      });

      if (repoId) localStorage.setItem(LAST_REPO_KEY, repoId);

      setContent("");
      setTags("");
      setWorkItemId("");
      setNewItemTitle("");
      setCreatingItem(false);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1500);

      const wasAtRisk = engagement?.streak.streakAtRisk;
      const hadLoggedToday = engagement?.streak.loggedToday;
      const prevMilestones = engagement?.milestones ?? [];

      const fresh = await refreshEngagement();
      const streak = fresh?.streak;

      let streakMsg = "Logged! You're building your history ✓";
      if (wasAtRisk && streak) {
        streakMsg = `Logged! ${streak.currentStreak}-day streak saved 🔥`;
      } else if (hadLoggedToday && streak && streak.todayCount > 1) {
        streakMsg = `Logged! ${streak.todayCount} entries today — keep going ✓`;
      } else if (streak && streak.currentStreak > 1) {
        streakMsg = `Logged! Day ${streak.currentStreak} of your streak 🔥`;
      } else {
        const next = fresh?.nextMilestone ?? engagement?.nextMilestone;
        if (next && !next.achieved && next.progress >= next.target - 1) {
          streakMsg = `Almost there — one more to unlock "${next.label}"!`;
        }
      }

      const newlyAchieved = fresh?.milestones.find(
        (m) =>
          m.achieved &&
          !prevMilestones.find((p) => p.id === m.id && p.achieved)
      );
      if (newlyAchieved) {
        streakMsg = `🎉 Milestone unlocked: ${newlyAchieved.label}!`;
      }

      showToast(streakMsg, "success");
      onCreated();
      textareaRef.current?.focus();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div
      className={`card p-4 transition-all duration-500 ${
        justSaved ? "log-success-pulse border-emerald-500/50" : ""
      }`}
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {QUICK_STARTERS.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => applyStarter(s.text)}
            className="btn-ghost text-xs"
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="What did you work on? (Type @ for repo, # for ADO story/tag, [[ for note)…"
          rows={2}
          className="input resize-y text-base"
        />

        <MentionAutocomplete
          textareaRef={textareaRef}
          text={content}
          onTextChange={setContent}
          onSelectRepo={(id) => setRepoId(id)}
          onSelectWorkItem={(id) => {
            setWorkItemId(id);
            setShowAdvanced(true);
          }}
          onAddTag={(tag) => {
            setTags((prev) => {
              const list = prev ? prev.split(",").map((t) => t.trim()) : [];
              if (!list.includes(tag)) list.push(tag);
              return list.join(", ");
            });
            setShowAdvanced(true);
          }}
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {/* Date Selector Pills */}
        <div className="flex items-center rounded-lg border border-border-soft bg-surface-2 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setDate(today())}
            className={`rounded px-2 py-1 font-medium transition-colors ${
              date === today() ? "bg-surface text-accent font-semibold shadow-sm" : "text-muted hover:text-foreground"
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setRelativeDate(-1)}
            className={`rounded px-2 py-1 font-medium transition-colors ${
              date !== today() ? "bg-surface text-accent font-semibold shadow-sm" : "text-muted hover:text-foreground"
            }`}
          >
            Yesterday
          </button>
        </div>

        <select
          value={repoId}
          onChange={(e) => {
            setRepoId(e.target.value);
            setWorkItemId("");
          }}
          className="input w-auto min-w-[140px] text-xs py-1.5"
        >
          <option value="">Repo (optional)</option>
          {repos.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setShowAdvanced((s) => !s)}
          className="btn-ghost text-xs py-1 px-2.5"
        >
          {showAdvanced ? "Less options" : "More options"}
        </button>

        <div className="ml-auto flex items-center gap-3">
          {wordCount > 0 && (
            <span className="text-[11px] font-mono text-muted hidden sm:inline">
              {wordCount} {wordCount === 1 ? "word" : "words"}
            </span>
          )}
          <span className="hidden text-[10px] font-mono text-muted sm:inline rounded bg-surface-2 px-1.5 py-0.5 border border-border-soft">
            ⌘+Enter
          </span>
          <button
            onClick={submit}
            disabled={submitting || !content.trim()}
            className="btn-primary py-1.5 px-3.5 text-xs"
          >
            {submitting ? "Saving…" : "Log it"}
          </button>
        </div>
      </div>

      {showAdvanced && (
        <div className="mt-3 space-y-3 border-t border-border-soft pt-3 animate-fade-up">
          <AdoWorkItemLinker
            onLinked={(item) => {
              setWorkItemId(item.id);
              if (item.repoId) setRepoId(item.repoId);
              setCreatingItem(false);
            }}
          />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input text-sm"
          />
          {!creatingItem ? (
            <select
              value={workItemId}
              onChange={(e) => {
                if (e.target.value === "__new__") {
                  setCreatingItem(true);
                  setWorkItemId("");
                } else {
                  setWorkItemId(e.target.value);
                  const item = workItems.find((w) => w.id === e.target.value);
                  if (item?.repoId) setRepoId(item.repoId);
                }
              }}
              className="input text-sm md:col-span-2"
            >
              <option value="">Work item</option>
              {repoItems.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.externalRef ? `#${w.externalRef} ` : ""}
                  [{w.adoType ?? w.type}] {w.title}
                </option>
              ))}
              <option value="__new__">+ New…</option>
            </select>
          ) : (
            <div className="col-span-2 flex gap-2 md:col-span-2">
              <select
                value={newItemType}
                onChange={(e) => setNewItemType(e.target.value as WorkItemType)}
                className="input w-24 text-sm"
              >
                <option value="BUG">Bug</option>
                <option value="STORY">Story</option>
                <option value="TASK">Task</option>
              </select>
              <input
                value={newItemTitle}
                onChange={(e) => setNewItemTitle(e.target.value)}
                placeholder="Work item title"
                className="input text-sm"
              />
            </div>
          )}
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="tags"
            className="input text-sm"
          />
          </div>
        </div>
      )}

      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
  );
}
