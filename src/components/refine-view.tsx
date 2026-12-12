"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { RepoDto } from "@/types/api";

interface DraftItem {
  title: string;
  type: "STORY" | "TASK" | "BUG";
  description?: string;
  acceptanceCriteria?: string;
}

interface BlastRadiusDto {
  target: string;
  impactedFiles: Array<{ path: string; repoId: string; hops: number }>;
  impactedSymbols: Array<{ name: string; kind: string; filePath?: string }>;
  relatedKnowledge: Array<{ kind: string; id: string; title: string; repoName?: string }>;
}

export function RefineView() {
  const [repos, setRepos] = useState<RepoDto[]>([]);
  const [repoId, setRepoId] = useState("");
  const [idea, setIdea] = useState("");
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState("");
  const [prd, setPrd] = useState("");
  const [items, setItems] = useState<DraftItem[]>([]);
  const [blastRadius, setBlastRadius] = useState<BlastRadiusDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<RepoDto[]>("/api/repos")
      .then(setRepos)
      .catch(() => {});
  }, []);

  const runStage = async (stage: "questions" | "prd" | "backlog" | "publish") => {
    if (!idea.trim()) return;
    setBusy(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await api<Record<string, unknown>>("/api/refine", {
        method: "POST",
        body: {
          stage,
          idea: idea.trim(),
          repoId: repoId || undefined,
          answers: answers.trim() || undefined,
          prd: prd.trim() || undefined,
          items: stage === "publish" ? items : undefined,
        },
      });
      if (res.blastRadius) setBlastRadius(res.blastRadius as BlastRadiusDto);
      if (stage === "questions") {
        setQuestions((res.questions as string[]) ?? []);
      } else if (stage === "prd") {
        setPrd((res.prd as string) ?? "");
      } else if (stage === "backlog") {
        setItems((res.items as DraftItem[]) ?? []);
      } else if (stage === "publish") {
        setStatusMsg(`Published ${res.createdCount ?? 0} work item(s) to DevLogger!`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Refine workflow failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-6 animate-fade-up">
      <div className="border-b border-border-soft pb-4">
        <h1 className="text-2xl font-bold tracking-tight">Refine AI</h1>
        <p className="mt-1 text-sm text-muted">
          Turn a feature idea into clarifying questions, an Engineering PRD with Blast Radius, and actionable backlog items.
        </p>
      </div>

      {/* Step 1: Idea & Target Repo */}
      <section className="card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">1. Feature Idea &amp; Scope</h2>
          <select
            value={repoId}
            onChange={(e) => setRepoId(e.target.value)}
            className="input w-56 text-xs"
          >
            <option value="">All repositories</option>
            {repos.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <textarea
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          rows={3}
          placeholder="Describe your feature idea (e.g. Add webhook-driven incremental GitHub PR sync with RRF search)…"
          className="input w-full resize-y"
        />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => runStage("questions")}
            disabled={busy || !idea.trim()}
            className="btn-primary text-xs"
          >
            {busy ? "Analyzing…" : "Step 1: Generate Questions & Blast Radius"}
          </button>
          <button
            onClick={() => runStage("prd")}
            disabled={busy || !idea.trim()}
            className="btn-ghost text-xs"
          >
            Step 2: Generate PRD
          </button>
          <button
            onClick={() => runStage("backlog")}
            disabled={busy || !idea.trim()}
            className="btn-ghost text-xs"
          >
            Step 3: Draft Backlog Items
          </button>
        </div>
        {error && <p className="text-xs text-red-400">{error}</p>}
        {statusMsg && <p className="text-xs text-emerald-400">{statusMsg}</p>}
      </section>

      {/* Blast Radius Summary */}
      {blastRadius && (
        <section className="card p-5 space-y-2">
          <h2 className="text-sm font-semibold">Blast Radius &amp; Related Memory</h2>
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div>
              <p className="font-semibold text-muted mb-1">
                Related Knowledge ({blastRadius.relatedKnowledge.length})
              </p>
              <ul className="space-y-1">
                {blastRadius.relatedKnowledge.slice(0, 6).map((k) => (
                  <li key={`${k.kind}-${k.id}`} className="truncate text-foreground">
                    <span className="font-mono text-accent">[{k.kind}]</span> {k.title}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-muted mb-1">
                Impacted Code Files ({blastRadius.impactedFiles.length})
              </p>
              {blastRadius.impactedFiles.length === 0 ? (
                <p className="text-muted">No indexed code files matched yet (use /api/graph/blast-radius POST to index files).</p>
              ) : (
                <ul className="space-y-1 font-mono">
                  {blastRadius.impactedFiles.slice(0, 6).map((f) => (
                    <li key={f.path} className="truncate">
                      {f.path} ({f.hops} hops)
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Step 2: Clarifying Questions */}
      {questions.length > 0 && (
        <section className="card p-5 space-y-3">
          <h2 className="text-sm font-semibold">2. Clarifying Questions</h2>
          <ul className="list-disc pl-5 space-y-1 text-xs text-foreground">
            {questions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
          <textarea
            value={answers}
            onChange={(e) => setAnswers(e.target.value)}
            rows={3}
            placeholder="Type your answers / constraints here, then click Step 2: Generate PRD…"
            className="input w-full resize-y text-xs"
          />
        </section>
      )}

      {/* Step 3: PRD */}
      {prd && (
        <section className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">3. Engineering PRD</h2>
            <button
              onClick={() => runStage("backlog")}
              disabled={busy}
              className="btn-primary text-xs"
            >
              Draft Backlog from PRD
            </button>
          </div>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-surface-2 p-4 font-mono text-xs leading-relaxed">
            {prd}
          </pre>
        </section>
      )}

      {/* Step 4: Draft Backlog & Publish */}
      {items.length > 0 && (
        <section className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">4. Draft Backlog ({items.length} items)</h2>
            <button
              onClick={() => runStage("publish")}
              disabled={busy}
              className="btn-primary text-xs"
            >
              Publish to DevLogger Work Items
            </button>
          </div>
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="rounded-lg border border-border-soft bg-surface-2/40 p-3 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                    {item.type}
                  </span>
                  <span className="text-sm font-medium">{item.title}</span>
                </div>
                {item.description && <p className="text-xs text-muted">{item.description}</p>}
                {item.acceptanceCriteria && (
                  <p className="text-[11px] text-muted">
                    <strong>AC:</strong> {item.acceptanceCriteria}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
