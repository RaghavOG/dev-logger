"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";

interface SyncReport {
  provider: string;
  repos: number;
  workItems: number;
  error?: string;
}

export function SyncButton({
  onSynced,
  label = "Import from GitHub / Azure DevOps",
}: {
  onSynced?: () => void;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [reports, setReports] = useState<SyncReport[] | null>(null);

  const sync = async () => {
    setBusy(true);
    setReports(null);
    try {
      const result = await api<SyncReport[]>("/api/sync", { method: "POST" });
      setReports(result);
      onSynced?.();
    } catch (e) {
      setReports([
        {
          provider: "sync",
          repos: 0,
          workItems: 0,
          error: e instanceof Error ? e.message : "Sync failed",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <button onClick={sync} disabled={busy} className="btn-primary">
        {busy ? "Importing…" : label}
      </button>
      {reports && (
        <div className="text-right text-xs text-muted">
          {reports.map((r) => (
            <p key={r.provider}>
              {r.error ? (
                <span className="text-red-400">
                  {r.provider}: {r.error}
                </span>
              ) : (
                <>
                  {r.provider}: {r.repos} repos, {r.workItems} work items
                </>
              )}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
