import type { WorkItemStatus, WorkItemType } from "@/types/api";

const TYPE_STYLES: Record<WorkItemType, string> = {
  BUG: "bg-red-500/15 text-red-400",
  STORY: "bg-emerald-500/15 text-emerald-400",
  TASK: "bg-sky-500/15 text-sky-400",
};

const STATUS_STYLES: Record<WorkItemStatus, string> = {
  OPEN: "bg-amber-500/15 text-amber-400",
  IN_PROGRESS: "bg-indigo-500/15 text-indigo-400",
  DONE: "bg-emerald-500/15 text-emerald-400",
};

export function TypeBadge({ type }: { type: WorkItemType }) {
  return <span className={`badge ${TYPE_STYLES[type]}`}>{type}</span>;
}

export function StatusBadge({ status }: { status: WorkItemStatus }) {
  return (
    <span className={`badge ${STATUS_STYLES[status]}`}>
      {status.replace("_", " ")}
    </span>
  );
}

export function TagBadge({ tag }: { tag: string }) {
  return <span className="badge bg-surface-2 text-muted">#{tag}</span>;
}

export function AdoBadge() {
  return (
    <span className="badge bg-sky-500/15 text-sky-400">ADO</span>
  );
}

export function AdoStateBadge({ state }: { state: string }) {
  const s = state.toLowerCase();
  const style =
    ["resolved", "closed", "done", "completed"].includes(s)
      ? "bg-emerald-500/15 text-emerald-400"
      : ["active", "in progress", "doing", "committed"].includes(s)
        ? "bg-indigo-500/15 text-indigo-400"
        : "bg-amber-500/15 text-amber-400";

  return <span className={`badge ${style}`}>{state}</span>;
}
