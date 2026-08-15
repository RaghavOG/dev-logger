"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { useToast } from "@/components/toast-provider";
import { getAllModelPricing, formatInr, usdToInr } from "@/lib/llm-pricing";

interface AdminTotals {
  totalSpendUsd: number;
  totalSpendInr: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  totalCalls: number;
  activeUsersCount: number;
  avgLatencyMs: number;
  projectedMonthSpendUsd: number;
  projectedMonthSpendInr: number;
  dailyRunRateUsd: number;
  dailyRunRateInr: number;
  globalKillswitch: boolean;
}

interface ModelBreakdownItem {
  model: string;
  callCount: number;
  totalTokens: number;
  costUsd: number;
  costInr: number;
  percentCost: number;
}

interface DailyTrendItem {
  date: string;
  costUsd: number;
  costInr: number;
  tokens: number;
  callCount: number;
}

interface TopSpenderItem {
  userId: string;
  name: string;
  email: string;
  role: string;
  monthlyBudgetUsd: number;
  monthlyBudgetInr: number;
  currentMonthSpendUsd: number;
  currentMonthSpendInr: number;
  percentUsed: number;
  totalTokens: number;
  isQuotaBlocked: boolean;
}

interface AdminStats {
  totals: AdminTotals;
  modelBreakdown: ModelBreakdownItem[];
  dailyTrend: DailyTrendItem[];
  topSpenders: TopSpenderItem[];
}

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN" | "SUPER_ADMIN";
  monthlyBudgetUsd: number;
  monthlyBudgetInr: number;
  tokenQuotaMonthly: number;
  isQuotaBlocked: boolean;
  currentSpendUsd: number;
  currentSpendInr: number;
  totalTokens: number;
  totalCalls: number;
  percentUsed: number;
}

interface LlmLogEntry {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  model: string;
  provider: string;
  endpoint: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costUsd: number;
  costInr: number;
  latencyMs: number;
  status: "SUCCESS" | "FAILED" | "RATE_LIMITED" | "QUOTA_EXCEEDED";
  errorMessage?: string;
  createdAt: string;
}

export function AdminView() {
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlTab = searchParams.get("tab") as "overview" | "users" | "logs" | "pricing" | "settings" | null;
  const initialTab = urlTab && ["overview", "users", "logs", "pricing", "settings"].includes(urlTab)
    ? urlTab
    : "overview";

  const [activeTab, setActiveTab] = useState<"overview" | "users" | "logs" | "pricing" | "settings">(initialTab);

  useEffect(() => {
    if (urlTab && ["overview", "users", "logs", "pricing", "settings"].includes(urlTab) && urlTab !== activeTab) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  const handleTabChange = (tabId: "overview" | "users" | "logs" | "pricing" | "settings") => {
    setActiveTab(tabId);
    router.replace(`/admin?tab=${tabId}`, { scroll: false });
  };
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [logs, setLogs] = useState<LlmLogEntry[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isForbidden, setIsForbidden] = useState(false);

  // Filters
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("ALL");
  const [logEndpointFilter, setLogEndpointFilter] = useState("ALL");
  const [logStatusFilter, setLogStatusFilter] = useState("ALL");

  // Editing User Modal State (Budget stored as USD in DB, shown as INR to admin)
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [editRole, setEditRole] = useState<"USER" | "ADMIN" | "SUPER_ADMIN">("USER");
  const [editBudgetInr, setEditBudgetInr] = useState<number>(1000);
  const [editTokenQuota, setEditTokenQuota] = useState<number>(500000);
  const [editIsBlocked, setEditIsBlocked] = useState<boolean>(false);
  const [isSavingUser, setIsSavingUser] = useState(false);

  // User Deep Dive Modal State
  const [inspectingUser, setInspectingUser] = useState<any | null>(null);
  const [isLoadingInspect, setIsLoadingInspect] = useState(false);

  // Killswitch Toggle
  const [isTogglingKillswitch, setIsTogglingKillswitch] = useState(false);

  const modelPricing = getAllModelPricing();

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, usersRes, logsRes, settingsRes] = await Promise.all([
        fetch("/api/admin/stats"),
        fetch("/api/admin/users"),
        fetch("/api/admin/logs?limit=100"),
        fetch("/api/admin/settings"),
      ]);

      if (statsRes.status === 403 || usersRes.status === 403) {
        setIsForbidden(true);
        setIsLoading(false);
        return;
      }

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData.users || []);
      }
      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setLogs(logsData.logs || []);
      }
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings(settingsData || {});
      }
    } catch (err) {
      console.error("Failed to load admin data:", err);
      showToast("Failed to load admin dashboard data", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openEditModal = (user: ManagedUser) => {
    setEditingUser(user);
    setEditRole(user.role);
    setEditBudgetInr(user.monthlyBudgetInr ?? Math.round(usdToInr(user.monthlyBudgetUsd)));
    setEditTokenQuota(user.tokenQuotaMonthly);
    setEditIsBlocked(user.isQuotaBlocked);
  };

  const applyQuotaPreset = (budgetInr: number, tokens: number) => {
    setEditBudgetInr(budgetInr);
    setEditTokenQuota(tokens);
  };

  const handleSaveUser = async (resetUsage: boolean = false) => {
    if (!editingUser) return;
    setIsSavingUser(true);
    try {
      // Convert INR budget to USD for backend database storage
      const budgetUsd = Math.round((editBudgetInr / 87.5) * 100) / 100;

      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: editRole,
          monthlyBudgetUsd: budgetUsd,
          tokenQuotaMonthly: editTokenQuota,
          isQuotaBlocked: editIsBlocked,
          resetUsage,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update user");
      }

      showToast(resetUsage ? "User updated & cycle spend reset!" : "User quota settings saved!", "success");
      setEditingUser(null);
      await loadData();
    } catch (err: any) {
      showToast(err.message || "Failed to save user", "error");
    } finally {
      setIsSavingUser(false);
    }
  };

  const openUserInspectModal = async (userId: string) => {
    setIsLoadingInspect(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/usage`);
      if (res.ok) {
        const data = await res.json();
        setInspectingUser(data);
      }
    } catch (err) {
      showToast("Failed to load user breakdown", "error");
    } finally {
      setIsLoadingInspect(false);
    }
  };

  const toggleGlobalKillswitch = async () => {
    const nextVal = stats?.totals.globalKillswitch ? "false" : "true";
    setIsTogglingKillswitch(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "global_llm_killswitch",
          value: nextVal,
        }),
      });
      if (!res.ok) throw new Error("Failed to update global killswitch");
      showToast(
        nextVal === "true"
          ? "🚨 Emergency Killswitch ACTIVATED. All LLM calls halted org-wide."
          : "✓ Emergency Killswitch DEACTIVATED. AI operations resumed.",
        nextVal === "true" ? "error" : "success"
      );
      await loadData();
    } catch (err: any) {
      showToast(err.message || "Failed to toggle killswitch", "error");
    } finally {
      setIsTogglingKillswitch(false);
    }
  };

  if (isForbidden) {
    return (
      <div className="mx-auto max-w-lg text-center py-20 space-y-4 animate-fade-up">
        <div className="text-4xl">🛡️</div>
        <h2 className="text-2xl font-bold text-foreground">Access Restricted</h2>
        <p className="text-sm text-muted">
          Administrator privileges are required to view the LLM Costing &amp; Quota Command Center.
        </p>
        <a href="/today" className="btn-primary inline-flex mt-4 text-xs font-semibold">
          Return to Daily Logger
        </a>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      !userSearch ||
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = userRoleFilter === "ALL" || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  const filteredLogs = logs.filter((l) => {
    if (logEndpointFilter !== "ALL" && l.endpoint !== logEndpointFilter) return false;
    if (logStatusFilter !== "ALL" && l.status !== logStatusFilter) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8 animate-fade-up">
      {/* Killswitch Alert Banner if Active */}
      {stats?.totals.globalKillswitch && (
        <div className="p-4 rounded-xl border border-rose-500/50 bg-rose-500/10 flex items-center justify-between gap-4 animate-pulse">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🚨</span>
            <div>
              <h4 className="text-sm font-bold text-rose-400">Emergency LLM Killswitch Active</h4>
              <p className="text-xs text-rose-300/80">
                All AI queries and embeddings across the organization are currently paused.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleGlobalKillswitch}
            disabled={isTogglingKillswitch}
            className="btn-primary bg-rose-600 hover:bg-rose-500 text-xs py-1.5 px-3 font-semibold"
          >
            {isTogglingKillswitch ? "Resuming..." : "Resume AI Operations"}
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-soft pb-5">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-0.5 text-xs text-amber-400 font-semibold mb-1">
            <span>🛡️ Enterprise Governance Deck</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            LLM Cost &amp; Quota Command Center (₹ INR)
          </h1>
          <p className="text-xs text-muted max-w-xl">
            Real-time token spend in Indian Rupees (₹), run-rate forecasting, per-engineer monthly quotas, and role administration.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/api/admin/logs/export"
            className="btn-ghost py-1.5 px-3 text-xs flex items-center gap-1 border border-border-soft font-mono"
            title="Download CSV Audit Log in INR"
          >
            <span>📥 Export CSV (₹)</span>
          </a>
          <button
            type="button"
            onClick={loadData}
            disabled={isLoading}
            className="btn-primary py-1.5 px-3.5 text-xs font-semibold flex items-center gap-1.5"
          >
            <span>{isLoading ? "Refreshing..." : "↻ Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-border-soft pb-3">
        {[
          { id: "overview", label: "📊 Spend Analytics & Forecast (₹)" },
          { id: "users", label: `👥 User Quotas (${users.length})` },
          { id: "logs", label: `📋 Live Audit Stream (${logs.length})` },
          { id: "pricing", label: "🏷️ Model Rates Matrix (₹)" },
          { id: "settings", label: "⚙️ Global Policies & Controls" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleTabChange(tab.id as any)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? "bg-accent text-white shadow-sm"
                : "bg-surface-2 text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & COST FORECASTING IN RUPEES */}
      {activeTab === "overview" && stats && (
        <div className="space-y-8 animate-fade-up">
          {/* KPI Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="card p-4 border border-border-soft bg-surface space-y-1">
              <span className="text-[11px] font-mono text-muted uppercase">Total Spend</span>
              <div className="text-xl font-bold text-emerald-400 font-mono">
                {formatInr(stats.totals.totalSpendInr || usdToInr(stats.totals.totalSpendUsd))}
              </div>
              <span className="text-[10px] text-muted block">All-time org spend</span>
            </div>

            <div className="card p-4 border border-border-soft bg-surface space-y-1">
              <span className="text-[11px] font-mono text-muted uppercase">Projected Month</span>
              <div className="text-xl font-bold text-amber-400 font-mono">
                {formatInr(stats.totals.projectedMonthSpendInr || usdToInr(stats.totals.projectedMonthSpendUsd))}
              </div>
              <span className="text-[10px] text-muted block">
                Run-rate: {formatInr(stats.totals.dailyRunRateInr || usdToInr(stats.totals.dailyRunRateUsd))}/day
              </span>
            </div>

            <div className="card p-4 border border-border-soft bg-surface space-y-1">
              <span className="text-[11px] font-mono text-muted uppercase">Total Tokens</span>
              <div className="text-xl font-bold text-foreground font-mono">
                {stats.totals.totalTokens.toLocaleString()}
              </div>
              <span className="text-[10px] text-muted block">Prompt + Completion</span>
            </div>

            <div className="card p-4 border border-border-soft bg-surface space-y-1">
              <span className="text-[11px] font-mono text-muted uppercase">Total Invocations</span>
              <div className="text-xl font-bold text-sky-400 font-mono">
                {stats.totals.totalCalls.toLocaleString()}
              </div>
              <span className="text-[10px] text-muted block">RAG + Embeddings</span>
            </div>

            <div className="card p-4 border border-border-soft bg-surface space-y-1">
              <span className="text-[11px] font-mono text-muted uppercase">Active Engineers</span>
              <div className="text-xl font-bold text-foreground font-mono">
                {stats.totals.activeUsersCount}
              </div>
              <span className="text-[10px] text-muted block">Provisioned users</span>
            </div>

            <div className="card p-4 border border-border-soft bg-surface space-y-1">
              <span className="text-[11px] font-mono text-muted uppercase">Avg Latency</span>
              <div className="text-xl font-bold text-foreground font-mono">
                {stats.totals.avgLatencyMs}ms
              </div>
              <span className="text-[10px] text-muted block">Per LLM request</span>
            </div>
          </div>

          {/* Model Breakdown & Top Spenders */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Model Cost Breakdown */}
            <div className="card p-5 border border-border-soft bg-surface space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground">Spend Breakdown by Model (₹ INR)</h3>
                <span className="text-xs text-muted font-mono">{stats.modelBreakdown.length} models active</span>
              </div>

              {stats.modelBreakdown.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted">
                  No LLM invocations recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.modelBreakdown.map((m) => {
                    const inrVal = m.costInr || usdToInr(m.costUsd);
                    return (
                      <div key={m.model} className="space-y-1 text-xs">
                        <div className="flex justify-between items-center font-mono">
                          <span className="font-semibold text-foreground">{m.model}</span>
                          <span className="text-emerald-400 font-bold">
                            {formatInr(inrVal)} ({m.percentCost}%)
                          </span>
                        </div>
                        <div className="w-full bg-surface-2 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-accent h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(4, m.percentCost)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-muted">
                          <span>{m.callCount} invocations</span>
                          <span>{m.totalTokens.toLocaleString()} tokens</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top Spending Engineers */}
            <div className="card p-5 border border-border-soft bg-surface space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground">Top Spending Engineers (₹ INR)</h3>
                <span className="text-xs text-muted font-mono">Click to inspect</span>
              </div>

              {stats.topSpenders.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted">
                  No user spend recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.topSpenders.slice(0, 5).map((u) => {
                    const spendInr = u.currentMonthSpendInr || usdToInr(u.currentMonthSpendUsd);
                    const budgetInr = u.monthlyBudgetInr || Math.round(usdToInr(u.monthlyBudgetUsd));
                    return (
                      <div
                        key={u.userId}
                        onClick={() => openUserInspectModal(u.userId)}
                        className="p-3 rounded-lg border border-border-soft bg-surface-2/30 space-y-1.5 text-xs cursor-pointer hover:border-accent transition-colors"
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground">{u.name}</span>
                            <span className="tag text-[10px] uppercase font-mono">{u.role}</span>
                          </div>
                          <span className="font-mono text-emerald-400 font-bold">
                            {formatInr(spendInr)} / {formatInr(budgetInr, { maxDecimals: 0 })}
                          </span>
                        </div>
                        <div className="w-full bg-surface-2 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              u.percentUsed > 90 ? "bg-rose-500" : u.percentUsed > 75 ? "bg-amber-500" : "bg-emerald-500"
                            }`}
                            style={{ width: `${Math.max(2, Math.min(100, u.percentUsed))}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-muted font-mono">
                          <span>{u.totalTokens.toLocaleString()} tokens</span>
                          <span>{u.percentUsed}% budget utilized 🔍</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 30-Day Cost Trend Bar Visualization in Rupees */}
          <div className="card p-5 border border-border-soft bg-surface space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">30-Day LLM Spend History (₹ INR)</h3>
              <span className="text-xs text-muted font-mono">Daily aggregated Indian Rupee spend</span>
            </div>

            <div className="flex items-end gap-1.5 h-32 pt-6 overflow-x-auto">
              {stats.dailyTrend.map((day) => {
                const inrCost = day.costInr || usdToInr(day.costUsd);
                const maxCost = Math.max(1.0, ...stats.dailyTrend.map((d) => d.costInr || usdToInr(d.costUsd)));
                const heightPercent = Math.max(4, Math.round((inrCost / maxCost) * 100));

                return (
                  <div
                    key={day.date}
                    className="flex-1 flex flex-col items-center gap-1 group relative min-w-[20px]"
                  >
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col items-center bg-popover text-foreground border border-border-soft text-[10px] p-2 rounded-lg shadow-xl z-20 whitespace-nowrap pointer-events-none font-mono">
                      <span className="font-bold">{day.date}</span>
                      <span className="text-emerald-400">{formatInr(inrCost)}</span>
                      <span className="text-muted">{day.callCount} calls • {day.tokens} tokens</span>
                    </div>

                    <div
                      className={`w-full rounded-t transition-all ${
                        inrCost > 0 ? "bg-accent group-hover:bg-accent-hover" : "bg-surface-2"
                      }`}
                      style={{ height: `${heightPercent}%` }}
                    />
                    <span className="text-[9px] text-muted rotate-45 origin-left font-mono">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER QUOTA & ROLE GOVERNANCE IN RUPEES */}
      {activeTab === "users" && (
        <div className="space-y-4 animate-fade-up">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="w-full sm:w-72">
              <input
                type="text"
                placeholder="Search user by name or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="input text-xs w-full"
              />
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-xs text-muted">Role:</span>
              {["ALL", "USER", "ADMIN", "SUPER_ADMIN"].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setUserRoleFilter(r)}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-medium ${
                    userRoleFilter === r
                      ? "bg-accent text-white font-bold"
                      : "bg-surface-2 text-muted hover:text-foreground"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* User Table */}
          <div className="rounded-xl border border-border-soft bg-surface overflow-x-auto shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-soft bg-surface-2/60 text-muted font-mono text-[11px]">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Monthly Budget (₹)</th>
                  <th className="p-3">Current Spend (₹)</th>
                  <th className="p-3">Token Quota</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft text-foreground font-mono">
                {filteredUsers.map((u) => {
                  const spendInr = u.currentSpendInr || usdToInr(u.currentSpendUsd);
                  const budgetInr = u.monthlyBudgetInr || Math.round(usdToInr(u.monthlyBudgetUsd));
                  return (
                    <tr key={u.id} className="hover:bg-surface-2/30 transition-colors">
                      <td className="p-3 font-sans">
                        <div className="font-semibold text-foreground">{u.name}</div>
                        <div className="text-[11px] text-muted font-mono">{u.email}</div>
                      </td>
                      <td className="p-3">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                            u.role === "SUPER_ADMIN"
                              ? "bg-rose-500/15 text-red-400 border-rose-500/30"
                              : u.role === "ADMIN"
                              ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                              : "bg-surface-2 text-muted border-border-soft"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-foreground">
                        {formatInr(budgetInr, { maxDecimals: 0 })}
                      </td>
                      <td className="p-3">
                        <div className="space-y-1">
                          <div className="text-emerald-400 font-bold">
                            {formatInr(spendInr)}{" "}
                            <span className="text-muted text-[10px]">({u.percentUsed}%)</span>
                          </div>
                          <div className="w-24 bg-surface-2 rounded-full h-1">
                            <div
                              className={`h-full rounded-full ${
                                u.percentUsed > 90
                                  ? "bg-rose-500"
                                  : u.percentUsed > 75
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                              }`}
                              style={{ width: `${Math.min(100, Math.max(2, u.percentUsed))}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-muted">
                        {u.tokenQuotaMonthly.toLocaleString()}
                      </td>
                      <td className="p-3">
                        {u.isQuotaBlocked ? (
                          <span className="text-[10px] text-rose-400 bg-rose-500/10 border border-rose-500/30 px-2 py-0.5 rounded font-bold">
                            BLOCKED
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded font-bold">
                            ACTIVE
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openUserInspectModal(u.id)}
                            className="btn-ghost py-1 px-2 text-xs border border-border-soft"
                            title="Inspect user token breakdown"
                          >
                            🔍
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="btn-ghost py-1 px-2.5 text-xs border border-border-soft hover:border-accent"
                          >
                            Configure ⚙
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: LIVE AUDIT LOG STREAM IN RUPEES */}
      {activeTab === "logs" && (
        <div className="space-y-4 animate-fade-up">
          {/* Filters & Export Bar */}
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs text-muted">Endpoint:</span>
              {["ALL", "RAG_QUERY", "EMBEDDING", "STANDUP", "APPRAISAL"].map((ep) => (
                <button
                  key={ep}
                  type="button"
                  onClick={() => setLogEndpointFilter(ep)}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-medium ${
                    logEndpointFilter === ep
                      ? "bg-accent text-white font-bold"
                      : "bg-surface-2 text-muted hover:text-foreground"
                  }`}
                >
                  {ep}
                </button>
              ))}

              <span className="text-xs text-muted ml-3">Status:</span>
              {["ALL", "SUCCESS", "FAILED", "QUOTA_EXCEEDED"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setLogStatusFilter(st)}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-medium ${
                    logStatusFilter === st
                      ? "bg-accent text-white font-bold"
                      : "bg-surface-2 text-muted hover:text-foreground"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <a
              href="/api/admin/logs/export"
              className="btn-ghost py-1 px-3 text-xs font-mono border border-border-soft"
            >
              📥 Download CSV (₹)
            </a>
          </div>

          <div className="rounded-xl border border-border-soft bg-surface overflow-x-auto shadow-sm">
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-border-soft bg-surface-2/60 text-muted text-[11px]">
                <tr>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">User</th>
                  <th className="p-3">Endpoint</th>
                  <th className="p-3">Model</th>
                  <th className="p-3">Tokens (P/C/Total)</th>
                  <th className="p-3">Cost (₹ INR)</th>
                  <th className="p-3">Latency</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft text-foreground">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-muted">
                      No matching LLM invocations found.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((l) => {
                    const costInr = l.costInr || usdToInr(l.costUsd);
                    return (
                      <tr key={l.id} className="hover:bg-surface-2/30 transition-colors">
                        <td className="p-3 text-muted text-[11px]">
                          {format(new Date(l.createdAt), "MMM d, HH:mm:ss")}
                        </td>
                        <td className="p-3 font-sans">
                          <div className="font-semibold text-foreground">{l.userName}</div>
                          <div className="text-[10px] text-muted font-mono">{l.userEmail}</div>
                        </td>
                        <td className="p-3">
                          <span className="tag text-[10px] font-bold">{l.endpoint}</span>
                        </td>
                        <td className="p-3 text-sky-400 font-semibold">{l.model}</td>
                        <td className="p-3 text-muted">
                          {l.promptTokens} / {l.completionTokens} /{" "}
                          <span className="text-foreground font-bold">{l.totalTokens}</span>
                        </td>
                        <td className="p-3 text-emerald-400 font-bold">
                          {formatInr(costInr, { maxDecimals: 4 })}
                        </td>
                        <td className="p-3 text-muted">{l.latencyMs}ms</td>
                        <td className="p-3">
                          {l.status === "SUCCESS" ? (
                            <span className="text-emerald-400 font-bold text-[11px]">✓ 200</span>
                          ) : (
                            <span className="text-rose-400 font-bold text-[11px]">✗ {l.status}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: MODEL PRICING TABLE IN RUPEES */}
      {activeTab === "pricing" && (
        <div className="space-y-6 animate-fade-up">
          <div className="card p-5 border border-border-soft bg-surface space-y-4">
            <h3 className="text-sm font-bold text-foreground">Active Model Pricing Matrix (₹ INR per 1 Million Tokens)</h3>
            <p className="text-xs text-muted">
              Standardized rates in Indian Rupees (₹) used to calculate real-time cost deductions per 1 Million tokens (1 USD = ₹87.50).
            </p>

            <div className="rounded-xl border border-border-soft bg-surface overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="border-b border-border-soft bg-surface-2/60 text-muted text-[11px]">
                  <tr>
                    <th className="p-3">Model Name</th>
                    <th className="p-3">Provider</th>
                    <th className="p-3">Input / 1M Tokens (₹)</th>
                    <th className="p-3">Output / 1M Tokens (₹)</th>
                    <th className="p-3">Purpose &amp; Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-soft text-foreground">
                  {modelPricing.map((p) => (
                    <tr key={p.model} className="hover:bg-surface-2/30 transition-colors">
                      <td className="p-3 font-bold text-accent">{p.model}</td>
                      <td className="p-3">
                        <span className="tag text-[10px]">{p.provider}</span>
                      </td>
                      <td className="p-3 text-emerald-400 font-bold">
                        {formatInr(p.inputPer1MInr)}
                      </td>
                      <td className="p-3 text-emerald-400 font-bold">
                        {p.outputPer1MInr > 0 ? formatInr(p.outputPer1MInr) : "—"}
                      </td>
                      <td className="p-3 font-sans text-muted text-[11px]">{p.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: GLOBAL POLICIES & EMERGENCY CONTROLS */}
      {activeTab === "settings" && (
        <div className="space-y-6 animate-fade-up">
          <div className="card p-6 border border-border-soft bg-surface space-y-6">
            <div>
              <h3 className="text-base font-bold text-foreground">Enterprise AI Governance Policies (₹ INR)</h3>
              <p className="text-xs text-muted">Org-wide budget limits, killswitches, and automated threshold alerts.</p>
            </div>

            {/* Emergency Killswitch */}
            <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-500/5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-rose-400">Emergency Org-Wide LLM Killswitch</h4>
                  <p className="text-xs text-muted">
                    Immediately halts all outgoing external LLM API calls and vector embeddings for all users.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleGlobalKillswitch}
                  disabled={isTogglingKillswitch}
                  className={`btn-primary text-xs py-1.5 px-4 font-semibold ${
                    stats?.totals.globalKillswitch
                      ? "bg-emerald-600 hover:bg-emerald-500"
                      : "bg-rose-600 hover:bg-rose-500"
                  }`}
                >
                  {isTogglingKillswitch
                    ? "Updating..."
                    : stats?.totals.globalKillswitch
                    ? "Resume AI Operations"
                    : "Activate Killswitch"}
                </button>
              </div>
            </div>

            {/* Default Quota Policy */}
            <div className="p-4 rounded-xl border border-border-soft bg-surface-2/30 space-y-3">
              <h4 className="text-sm font-bold text-foreground">New User Provisioning Policy</h4>
              <p className="text-xs text-muted">
                Newly registered engineers will automatically be assigned these initial limits:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono pt-2">
                <div className="p-3 bg-surface rounded-lg border border-border-soft">
                  <span className="text-muted block">Default Monthly Rupee Budget</span>
                  <span className="text-base font-bold text-emerald-400">₹875.00 / month</span>
                </div>
                <div className="p-3 bg-surface rounded-lg border border-border-soft">
                  <span className="text-muted block">Default Token Limit</span>
                  <span className="text-base font-bold text-foreground">500,000 tokens</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* USER EDIT MODAL IN RUPEES */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-up">
          <div className="card max-w-lg w-full p-6 border border-border-soft bg-surface space-y-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-border-soft pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">Configure User Quotas (₹ INR)</h3>
                <p className="text-xs text-muted">{editingUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-muted hover:text-foreground text-sm font-mono"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Quick Quota Presets in Rupees */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">1-Click Rupee Tier Presets</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => applyQuotaPreset(500, 500000)}
                    className="btn-ghost py-1 text-xs border border-border-soft"
                  >
                    Standard (₹500)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuotaPreset(1500, 1500000)}
                    className="btn-ghost py-1 text-xs border border-border-soft"
                  >
                    Senior (₹1,500)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuotaPreset(3500, 4000000)}
                    className="btn-ghost py-1 text-xs border border-border-soft"
                  >
                    Staff (₹3,500)
                  </button>
                </div>
              </div>

              {/* Role Selection */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Account Role</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as any)}
                  className="input text-xs w-full"
                >
                  <option value="USER">USER (Regular Engineer)</option>
                  <option value="ADMIN">ADMIN (Team Lead / Manager)</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN (Platform Owner)</option>
                </select>
              </div>

              {/* Monthly Budget INR */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Monthly Budget Limit (₹ INR)</label>
                <input
                  type="number"
                  step="100"
                  min="0"
                  max="500000"
                  value={editBudgetInr}
                  onChange={(e) => setEditBudgetInr(Number(e.target.value))}
                  className="input text-xs w-full font-mono"
                />
                <span className="text-[10px] text-muted">
                  Current spend: {formatInr(editingUser.currentSpendInr || usdToInr(editingUser.currentSpendUsd))}
                </span>
              </div>

              {/* Token Quota */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Monthly Token Limit</label>
                <input
                  type="number"
                  step="50000"
                  min="0"
                  max="100000000"
                  value={editTokenQuota}
                  onChange={(e) => setEditTokenQuota(Number(e.target.value))}
                  className="input text-xs w-full font-mono"
                />
              </div>

              {/* Block Toggle */}
              <div className="flex items-center gap-3 p-3 rounded-lg border border-border-soft bg-surface-2/30">
                <input
                  type="checkbox"
                  id="isBlockedToggle"
                  checked={editIsBlocked}
                  onChange={(e) => setEditIsBlocked(e.target.checked)}
                  className="rounded border-border-soft text-accent"
                />
                <label htmlFor="isBlockedToggle" className="text-xs cursor-pointer">
                  <span className="font-bold text-rose-400">Pause / Block LLM Access</span>
                  <p className="text-[10px] text-muted">Immediately blocks AI queries and embeddings for this user.</p>
                </label>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-soft pt-4">
              <button
                type="button"
                onClick={() => handleSaveUser(true)}
                disabled={isSavingUser}
                className="btn-ghost text-rose-400 border border-rose-500/30 hover:bg-rose-500/10 text-xs py-1.5 px-3"
              >
                Reset Cycle Spend
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="btn-ghost text-xs py-1.5 px-3"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveUser(false)}
                  disabled={isSavingUser}
                  className="btn-primary text-xs py-1.5 px-4 font-semibold"
                >
                  {isSavingUser ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* USER DEEP DIVE INSPECTION MODAL IN RUPEES */}
      {inspectingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-up">
          <div className="card max-w-2xl w-full p-6 border border-border-soft bg-surface space-y-5 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-border-soft pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Usage Breakdown: {inspectingUser.user.name}
                </h3>
                <p className="text-xs text-muted font-mono">{inspectingUser.user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingUser(null)}
                className="text-muted hover:text-foreground text-sm font-mono"
              >
                ✕
              </button>
            </div>

            {/* Model Breakdown for this user */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Models Utilized (₹ INR)</h4>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                {inspectingUser.modelsUsed.map((m: any) => {
                  const inrCost = m.costInr || usdToInr(m.costUsd);
                  return (
                    <div key={m.model} className="p-2.5 rounded-lg border border-border-soft bg-surface-2/40">
                      <span className="font-bold text-sky-400 block">{m.model}</span>
                      <span className="text-emerald-400 font-bold">{formatInr(inrCost)}</span>
                      <span className="text-muted text-[10px] block">{m.count} calls • {m.tokens.toLocaleString()} tokens</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Queries in Rupees */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Last 20 Invocations</h4>
              <div className="rounded-lg border border-border-soft bg-surface overflow-x-auto max-h-60">
                <table className="w-full text-left font-mono text-[11px]">
                  <thead className="border-b border-border-soft bg-surface-2/60 text-muted">
                    <tr>
                      <th className="p-2">Time</th>
                      <th className="p-2">Endpoint</th>
                      <th className="p-2">Model</th>
                      <th className="p-2">Tokens</th>
                      <th className="p-2">Cost (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft">
                    {inspectingUser.recentLogs.map((l: any) => {
                      const costInr = l.costInr || usdToInr(l.costUsd);
                      return (
                        <tr key={l.id}>
                          <td className="p-2 text-muted">{format(new Date(l.createdAt), "HH:mm:ss")}</td>
                          <td className="p-2 text-accent font-bold">{l.endpoint}</td>
                          <td className="p-2 text-sky-400">{l.model}</td>
                          <td className="p-2 text-muted">{l.totalTokens}</td>
                          <td className="p-2 text-emerald-400">{formatInr(costInr, { maxDecimals: 4 })}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t border-border-soft pt-3 text-right">
              <button
                type="button"
                onClick={() => setInspectingUser(null)}
                className="btn-ghost text-xs py-1.5 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
