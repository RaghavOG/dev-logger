"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import type { WorkItemDto } from "@/types/api";

/** Link a log entry to an ADO work item by id (#12345) or URL. */
export function AdoWorkItemLinker({
  onLinked,
}: {
  onLinked: (item: WorkItemDto) => void;
}) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linked, setLinked] = useState<WorkItemDto | null>(null);

  const lookup = async () => {
    if (!input.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const item = await api<WorkItemDto>("/api/ado/lookup", {
        method: "POST",
        body: { id: input.trim() },
      });
      setLinked(item);
      onLinked(item);
      setInput("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lookup failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), lookup())}
          placeholder="ADO #12345 or paste work item URL"
          className="input min-w-[200px] flex-1 text-sm"
        />
        <button
          type="button"
          onClick={lookup}
          disabled={busy || !input.trim()}
          className="btn-ghost text-xs"
        >
          {busy ? "Looking up…" : "Link ADO item"}
        </button>
      </div>
      {linked && (
        <p className="text-xs text-emerald-400">
          Linked #{linked.externalRef}: {linked.title}
        </p>
      )}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
