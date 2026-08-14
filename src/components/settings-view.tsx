"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { SyncButton } from "@/components/sync-button";
import { ApiKeysManager } from "@/components/api-keys-manager";
import type { AdoStatusDto, IntegrationStatusDto, ModelsResponseDto } from "@/types/api";

interface UserQuotaDto {
  userId: string;
  role: string;
  monthlyBudgetUsd: number;
  monthlyBudgetInr?: number;
  tokenQuotaMonthly: number;
  isQuotaBlocked: boolean;
  currentMonthSpendUsd: number;
  currentMonthSpendInr?: number;
  currentMonthTokens: number;
  totalCallsMonth: number;
  percentSpendUsed: number;
  percentTokensUsed: number;
  isExceeded: boolean;
  remainingBudgetUsd: number;
  remainingBudgetInr?: number;
  resetDate: string;
}

export function SettingsView() {
  const [models, setModels] = useState<ModelsResponseDto | null>(null);
  const [health, setHealth] = useState<{ integrations: IntegrationStatusDto } | null>(null);
  const [ado, setAdo] = useState<AdoStatusDto | null>(null);
  const [quota, setQuota] = useState<UserQuotaDto | null>(null);

  useEffect(() => {
    api<ModelsResponseDto>("/api/models").then(setModels).catch(() => {});
    api<{ integrations: IntegrationStatusDto }>("/api/health").then(setHealth).catch(() => {});
    api<AdoStatusDto>("/api/ado?view=status").then(setAdo).catch(() => {});
    api<UserQuotaDto>("/api/quota").then(setQuota).catch(() => {});
  }, []);

  const integrations = health?.integrations;

  return (
    <div className="flex flex-col gap-8">
      {/* Personal LLM Quota & Usage Card */}
      {quota && (
        <section className="card p-5 border border-border-soft bg-surface space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-foreground">Personal AI Quota &amp; Spending</h2>
                <span className="tag text-[10px] font-mono uppercase">{quota.role}</span>
              </div>
              <p className="text-xs text-muted mt-0.5">
                Billing cycle resets on <strong className="text-foreground font-mono">{quota.resetDate}</strong>
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-muted block">Current Cycle Spend</span>
              <span className="text-base font-bold text-emerald-400 font-mono">
                ₹{quota.currentMonthSpendInr?.toFixed(2) ?? (quota.currentMonthSpendUsd * 87.5).toFixed(2)}{" "}
                <span className="text-xs text-muted font-normal">/ ₹{quota.monthlyBudgetInr ?? Math.round(quota.monthlyBudgetUsd * 87.5)}</span>
              </span>
            </div>
          </div>

          {/* Progress Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5 bg-surface-2/40 p-3 rounded-lg border border-border-soft">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-muted">Monthly Rupee Budget</span>
                <span className="font-semibold text-foreground">{quota.percentSpendUsed}% utilized</span>
              </div>
              <div className="w-full bg-surface-2 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    quota.percentSpendUsed > 90
                      ? "bg-rose-500"
                      : quota.percentSpendUsed > 75
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, quota.percentSpendUsed))}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-muted font-mono">
                <span>₹{quota.remainingBudgetInr?.toFixed(2) ?? (quota.remainingBudgetUsd * 87.5).toFixed(2)} remaining</span>
                <span>₹{quota.monthlyBudgetInr ?? Math.round(quota.monthlyBudgetUsd * 87.5)} cap</span>
              </div>
            </div>

            <div className="space-y-1.5 bg-surface-2/40 p-3 rounded-lg border border-border-soft">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-muted">Token Consumption</span>
                <span className="font-semibold text-foreground">{quota.percentTokensUsed}% utilized</span>
              </div>
              <div className="w-full bg-surface-2 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    quota.percentTokensUsed > 90
                      ? "bg-rose-500"
                      : quota.percentTokensUsed > 75
                      ? "bg-amber-500"
                      : "bg-sky-500"
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, quota.percentTokensUsed))}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-muted font-mono">
                <span>{quota.currentMonthTokens.toLocaleString()} tokens used</span>
                <span>{quota.tokenQuotaMonthly.toLocaleString()} cap</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {ado?.configured && (
        <section className="card overflow-hidden p-0">
          <div className="bg-gradient-to-r from-sky-500/10 to-transparent px-5 py-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold">Azure DevOps</h2>
                <p className="mt-1 text-sm text-muted">
                  Organization:{" "}
                  <a
                    href={`https://dev.azure.com/${ado.org}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-accent hover:underline"
                  >
                    {ado.org}
                  </a>
                </p>
                <p className="mt-2 text-xs text-muted">
                  {ado.totals.workItems} work items · {ado.totals.projects}{" "}
                  projects · {ado.activeItems} active
                  {ado.authMethod && (
                    <> · auth: {ado.authMethod === "pat" ? "PAT" : "OAuth"}</>
                  )}
                </p>
              </div>
              <SyncButton
                label="Sync ADO"
                onSynced={() => {
                  api<AdoStatusDto>("/api/ado?view=status").then(setAdo).catch(() => {});
                }}
              />
            </div>
          </div>
        </section>
      )}

      <section className="card p-5">
        <h2 className="mb-4 text-sm font-semibold">Integrations</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {integrations ? (
            <>
              <StatusRow label="PostgreSQL" ok={integrations.postgres} />
              <StatusRow label="Neo4j graph" ok={integrations.neo4j} />
              <StatusRow label="LLM (chat)" ok={integrations.llm} />
              <StatusRow label="Embeddings" ok={integrations.embeddings} />
              <StatusRow label="GitHub auth" ok={integrations.githubAuth} />
              <StatusRow label="Microsoft auth" ok={integrations.microsoftAuth} />
              <StatusRow label="Azure DevOps sync" ok={integrations.azureDevops} />
            </>
          ) : (
            <div className="skeleton h-20 sm:col-span-2" />
          )}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="mb-4 text-sm font-semibold">Chat models</h2>
        {models?.chat.length ? (
          <ul className="flex flex-col gap-2">
            {models.chat.map((m) => (
              <li key={m.id} className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2 text-sm">
                <span>{m.label}</span>
                <code className="font-mono text-xs text-muted">{m.model}</code>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">
            No chat models configured. Set OPENAI_API_KEY and OPENAI_CHAT_MODEL
            (or LLM_CHAT_MODELS).
          </p>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-4 text-sm font-semibold">Embedding models</h2>
        {models?.embedding.length ? (
          <ul className="flex flex-col gap-2">
            {models.embedding.map((m) => (
              <li key={m.id} className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2 text-sm">
                <span>{m.label}</span>
                <code className="font-mono text-xs text-muted">{m.model}</code>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No embedding models configured.</p>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-4 text-sm font-semibold">Export</h2>
        <p className="mb-3 text-sm text-muted">
          Download all your log entries as Markdown or JSON.
        </p>
        <div className="flex flex-wrap gap-3">
          <a href="/api/export?format=markdown" className="btn-primary">
            Export Markdown
          </a>
          <a href="/api/export?format=json" className="btn-ghost">
            Export JSON
          </a>
          <a href="/api/export?format=standup" className="btn-ghost">
            Export Standup
          </a>
        </div>
      </section>

      <ApiKeysManager />
    </div>
  );
}

function StatusRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2 text-sm">
      <span>{label}</span>
      <span
        className={`badge ${ok ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"}`}
      >
        {ok ? "configured" : "missing"}
      </span>
    </div>
  );
}
