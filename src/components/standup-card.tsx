"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/toast-provider";
import type { StandupDto } from "@/types/api";

export function StandupCard() {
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

  const copyPlain = async () => {
    if (!standup) return;
    await navigator.clipboard.writeText(standup.plain);
    showToast("Standup copied to clipboard", "success");
  };

  if (loading) return <div className="skeleton h-48 rounded-xl" />;

  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Standup ready</h2>
        <div className="flex gap-2">
          <button onClick={load} className="btn-ghost text-xs">
            Refresh
          </button>
          <button onClick={copyPlain} className="btn-primary text-xs">
            Copy for standup
          </button>
          <a href="/api/export?format=standup" className="btn-ghost text-xs">
            Download .md
          </a>
        </div>
      </div>
      {standup && (
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-surface-2 p-4 text-xs leading-relaxed text-muted">
          {standup.plain}
        </pre>
      )}
    </section>
  );
}
