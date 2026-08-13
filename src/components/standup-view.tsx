"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/toast-provider";
import type { StandupDto } from "@/types/api";

export function StandupView() {
  const { showToast } = useToast();
  const [standup, setStandup] = useState<StandupDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStandup(await api<StandupDto>("/api/standup"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    showToast(`${label} copied`, "success");
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Standup</h1>
        <p className="mt-1 text-sm text-muted">
          Auto-generated from yesterday&apos;s logs, today&apos;s entries, and
          open Azure DevOps work items.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={load} className="btn-ghost text-sm">
          Refresh
        </button>
        {standup && (
          <>
            <button
              onClick={() => copy(standup.plain, "Plain text")}
              className="btn-primary text-sm"
            >
              Copy plain text
            </button>
            <button
              onClick={() => copy(standup.markdown, "Markdown")}
              className="btn-ghost text-sm"
            >
              Copy markdown
            </button>
            <a href="/api/export?format=standup" className="btn-ghost text-sm">
              Download .md
            </a>
          </>
        )}
      </div>

      {loading && <div className="skeleton h-96 rounded-xl" />}

      {!loading && standup && (
        <div className="card p-6">
          <pre className="whitespace-pre-wrap text-sm leading-relaxed">
            {standup.plain}
          </pre>
        </div>
      )}
    </div>
  );
}
