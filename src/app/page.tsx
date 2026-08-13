"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-provider";

export default function HomePage() {
  const [activeFeature, setActiveFeature] = useState<"logging" | "rag" | "graph" | "appraisal" | "mcp">("rag");

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-accent/20 transition-colors duration-200">
      {/* ────────────────── Header / Navigation ────────────────── */}
      <header className="sticky top-0 z-50 border-b border-border-soft bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white font-mono font-bold text-sm shadow-md shadow-accent/20 group-hover:scale-105 transition-transform">
              DL
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight leading-none">
                DevLogger
              </span>
              <span className="text-[10px] font-mono text-muted uppercase tracking-wider mt-0.5">
                Enterprise Engineering Hub
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 md:flex text-sm text-muted">
            <a href="#platform" className="transition-colors hover:text-foreground">
              Platform
            </a>
            <a href="#intelligence" className="transition-colors hover:text-foreground">
              AI &amp; Knowledge Graph
            </a>
            <a href="#enterprise-value" className="transition-colors hover:text-foreground">
              Why DevLogger
            </a>
            <a href="#security" className="transition-colors hover:text-foreground">
              Security &amp; SSO
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle collapsed />
            <Link
              href="/today"
              className="btn-primary px-4 py-2 text-xs font-semibold sm:text-sm flex items-center gap-1.5 shadow-lg shadow-accent/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <span>Open DevLogger</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>
      </header>

      {/* ────────────────── Hero Section ────────────────── */}
      <section className="relative pt-16 pb-20 md:pt-24 md:pb-28 border-b border-border-soft overflow-hidden">
        {/* Subtle geometric lighting accents */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full pointer-events-none -z-10">
          <div className="absolute top-12 left-1/4 h-72 w-72 rounded-full bg-accent/10 blur-[100px]" />
          <div className="absolute top-20 right-1/4 h-80 w-80 rounded-full bg-accent-2/10 blur-[120px]" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            {/* Enterprise Tag */}
            <div className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-surface-2 px-3.5 py-1 text-xs text-muted shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono text-[11px] font-semibold text-foreground uppercase tracking-wider">
                Internal Engineering Intelligence &amp; Work Journal
              </span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl md:text-7xl leading-[1.08] text-foreground">
              The Collective Memory of Your{" "}
              <span className="text-gradient">Engineering Organization.</span>
            </h1>

            {/* Subheadline */}
            <p className="text-base sm:text-lg md:text-xl text-muted leading-relaxed max-w-3xl mx-auto">
              DevLogger captures daily commits, bug fixes, and ticket updates in <strong className="text-foreground">under 30 seconds</strong>, transforming fragmented developer activity into a searchable, citation-backed <strong className="text-accent">Knowledge Graph</strong>.
            </p>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap justify-center items-center gap-4">
              <Link
                href="/today"
                className="btn-primary px-8 py-3.5 text-sm font-bold shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <span>Go to Today Logger</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                  <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>

              <Link
                href="/dashboard"
                className="btn-ghost px-6 py-3.5 text-sm font-bold text-foreground hover:bg-surface-2 transition-all border border-border-soft"
              >
                <span>Engineering Dashboard</span>
              </Link>
            </div>

            {/* Enterprise Engineering Pulse Strip */}
            <div className="pt-8 flex flex-wrap justify-center items-center gap-x-8 gap-y-3 text-xs font-mono text-muted border-t border-border-soft/60">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                <span>Single Sign-On (Entra ID &amp; GitHub)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>Neo4j Graph &amp; pgvector RAG</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                <span>Cursor &amp; Claude MCP IDE Server</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ────────────────── Interactive Platform Command Deck ────────────────── */}
      <section id="platform" className="py-20 bg-surface-2/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-14 space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest text-accent font-semibold">
              Live Platform Capabilities
            </span>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Built for how engineers actually work.
            </h2>
            <p className="text-sm text-muted">
              Select an engine module below to explore how DevLogger streamlines engineering recall.
            </p>
          </div>

          {/* Split-Pane Command Deck */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch max-w-6xl mx-auto">
            {/* Left Module Switcher (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-2.5">
              {[
                {
                  id: "rag" as const,
                  badge: "AI Recall",
                  title: "Citation-Backed RAG Search",
                  desc: "Ask natural language questions across all historical logs, PRs, and notes.",
                },
                {
                  id: "logging" as const,
                  badge: "< 30s Speed",
                  title: "Frictionless Daily Logging",
                  desc: "Quick log composer with #tag and @repo autocomplete and ADO ticket sync.",
                },
                {
                  id: "graph" as const,
                  badge: "Neo4j Graph",
                  title: "Enterprise Knowledge Graph",
                  desc: "Visualize entity relations between repositories, tickets, developers, and RFCs.",
                },
                {
                  id: "appraisal" as const,
                  badge: "1-Click PDF",
                  title: "Quarterly Appraisal Exporter",
                  desc: "Instant promotion packet summarizing shipped features, bug fixes, and blockers.",
                },
                {
                  id: "mcp" as const,
                  badge: "IDE Integration",
                  title: "Model Context Protocol (MCP)",
                  desc: "14 tools exposed directly to Cursor, VS Code, and Claude Desktop with API keys.",
                },
              ].map((mod) => {
                const isSelected = activeFeature === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setActiveFeature(mod.id)}
                    className={`text-left p-4 rounded-xl border transition-all duration-150 ${
                      isSelected
                        ? "bg-surface border-accent shadow-md shadow-accent/10"
                        : "bg-surface/40 border-border-soft hover:bg-surface hover:border-border-soft/80 text-muted"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-sm font-bold ${isSelected ? "text-foreground" : "text-foreground/80"}`}>
                        {mod.title}
                      </span>
                      <span
                        className={`text-[10px] font-mono rounded px-1.5 py-0.5 border ${
                          isSelected
                            ? "bg-accent-soft border-accent/40 text-accent font-semibold"
                            : "bg-surface-2 border-border-soft text-muted"
                        }`}
                      >
                        {mod.badge}
                      </span>
                    </div>
                    <p className="text-xs text-muted leading-relaxed">{mod.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Right Interactive Preview Deck (7 cols) */}
            <div className="lg:col-span-7 card p-6 bg-surface flex flex-col justify-center border-accent/30 shadow-xl min-h-[420px]">
              {activeFeature === "rag" && (
                <div className="space-y-4 animate-fade-up">
                  <div className="flex items-center justify-between border-b border-border-soft pb-3">
                    <span className="font-mono text-xs font-semibold text-accent flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                      Ask AI Engine (Semantic pgvector + SQL)
                    </span>
                    <span className="tag text-[10px]">Dual Retrieval</span>
                  </div>

                  <div className="space-y-3 font-sans text-xs">
                    <div className="p-3 rounded-lg bg-surface-2/60 border border-border-soft text-foreground">
                      <span className="font-semibold text-muted block mb-1">Developer Question:</span>
                      &quot;How did we resolve the redis timeout in payment-gateway during the Q3 migration?&quot;
                    </div>

                    <div className="p-4 rounded-xl bg-accent-soft/30 border border-accent/30 space-y-2 text-foreground">
                      <span className="font-semibold text-accent block">Grounded AI Answer:</span>
                      <p className="leading-relaxed text-muted">
                        On <strong>August 14</strong>, the Redis timeout was resolved in repository <code className="text-foreground">payment-gateway</code> by increasing the pool connection timeout from 2s to 10s and adding exponential backoff retry logic.
                      </p>
                      <div className="pt-2 flex flex-wrap gap-2 text-[11px] font-mono">
                        <span className="rounded bg-surface px-2 py-0.5 border border-border-soft text-accent">
                          📄 LogEntry #210 (payment-gateway)
                        </span>
                        <span className="rounded bg-surface px-2 py-0.5 border border-border-soft text-accent">
                          🎫 ADO #10492 (fix redis connection pool)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeFeature === "logging" && (
                <div className="space-y-4 animate-fade-up">
                  <div className="flex items-center justify-between border-b border-border-soft pb-3">
                    <span className="font-mono text-xs font-semibold text-accent">
                      Fast Daily Log Composer
                    </span>
                    <span className="tag text-[10px]">Live Autocomplete</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="rounded-xl border border-border-soft bg-surface-2/60 p-4 font-mono space-y-2">
                      <p className="text-foreground">
                        Implemented JWT refresh rotation in <span className="text-accent font-bold">@auth-service</span> for <span className="text-emerald-400 font-bold">#10840</span> <span className="text-purple-400">#security</span> <span className="text-purple-400">#performance</span>
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="panel p-2.5">
                        <span className="text-muted block text-[10px]">Auto Vectorized</span>
                        <strong className="text-emerald-400">PostgreSQL</strong>
                      </div>
                      <div className="panel p-2.5">
                        <span className="text-muted block text-[10px]">Graph Synchronized</span>
                        <strong className="text-sky-400">Neo4j Bolt</strong>
                      </div>
                      <div className="panel p-2.5">
                        <span className="text-muted block text-[10px]">Assigned Ticket</span>
                        <strong className="text-amber-400">ADO #10840</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeFeature === "graph" && (
                <div className="space-y-4 animate-fade-up text-center py-4">
                  <div className="h-12 w-12 rounded-xl bg-accent-soft text-accent border border-accent/40 flex items-center justify-center mx-auto">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
                      <circle cx="6" cy="6" r="2.5" />
                      <circle cx="18" cy="8" r="2.5" />
                      <circle cx="12" cy="18" r="2.5" />
                      <path d="M8.2 7.2l7.3 0.5M7.2 8.2l3.6 7.6M16.8 10.2l-3.4 5.8" strokeLinecap="round" />
                    </svg>
                  </div>
                  <h3 className="text-base font-bold">Neo4j Entity Relationship Graph</h3>
                  <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
                    Automatically discovers connections across services: <code>Developer → Repo → WorkItem → LogEntry → Note → Tag</code> with live physics HUD controls.
                  </p>
                  <div className="flex justify-center gap-2 text-xs font-mono pt-2">
                    <span className="rounded bg-surface-2 px-2.5 py-1 border border-border-soft text-emerald-400">14 Repos</span>
                    <span className="rounded bg-surface-2 px-2.5 py-1 border border-border-soft text-indigo-400">148 Log Nodes</span>
                    <span className="rounded bg-surface-2 px-2.5 py-1 border border-border-soft text-purple-400">52 ADO Tickets</span>
                  </div>
                </div>
              )}

              {activeFeature === "appraisal" && (
                <div className="space-y-4 animate-fade-up">
                  <div className="flex items-center justify-between border-b border-border-soft pb-3">
                    <span className="font-mono text-xs font-semibold text-accent">
                      Q1 Performance Review Packet
                    </span>
                    <span className="tag text-[10px]">Print / Markdown</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="panel p-2"><span className="text-muted block text-[10px]">Stories</span><strong className="text-emerald-400 text-sm">24</strong></div>
                    <div className="panel p-2"><span className="text-muted block text-[10px]">Bugs</span><strong className="text-red-400 text-sm">11</strong></div>
                    <div className="panel p-2"><span className="text-muted block text-[10px]">Repos</span><strong className="text-sky-400 text-sm">5</strong></div>
                    <div className="panel p-2"><span className="text-muted block text-[10px]">Velocity</span><strong className="text-accent text-sm">92%</strong></div>
                  </div>

                  <p className="text-xs text-muted leading-relaxed">
                    Generates verifiable executive accomplishments, list of delivered stories, and resolved blockers ready for self-appraisals and promotion committees.
                  </p>
                </div>
              )}

              {activeFeature === "mcp" && (
                <div className="space-y-4 animate-fade-up">
                  <div className="flex items-center justify-between border-b border-border-soft pb-3">
                    <span className="font-mono text-xs font-semibold text-accent">
                      Model Context Protocol (14 Tools)
                    </span>
                    <span className="tag text-[10px]">Cursor &amp; Claude</span>
                  </div>

                  <pre className="rounded-xl bg-surface-2 p-3 font-mono text-[11px] text-foreground overflow-x-auto border border-border-soft">
{`// Query your past logs from Cursor chat:
"What bug fixes did I ship in auth-service this sprint?"

// MCP Tool Execution:
→ devlogger_get_logs({ repoName: "auth-service" })
✓ 4 entries retrieved with citations`}
                  </pre>
                  <p className="text-xs text-muted">
                    Authenticate securely using personal company API keys (<code>dl_live_...</code>).
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ────────────────── 6 Pillars of Value for Engineering Teams ────────────────── */}
      <section id="enterprise-value" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest text-accent font-semibold">
              Organizational Value
            </span>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Why company engineering teams use DevLogger
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="card card-hover p-6 space-y-3">
              <div className="h-9 w-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-sm">
                01
              </div>
              <h3 className="text-base font-semibold">Eliminate Context Loss</h3>
              <p className="text-xs text-muted leading-relaxed">
                When developers switch teams or leave projects, their mental model usually leaves with them. DevLogger preserves institutional memory permanently.
              </p>
            </div>

            <div className="card card-hover p-6 space-y-3">
              <div className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm">
                02
              </div>
              <h3 className="text-base font-semibold">Instant Standups &amp; Syncs</h3>
              <p className="text-xs text-muted leading-relaxed">
                Engineers don&apos;t need to remember what they worked on yesterday. DevLogger formats yesterday&apos;s merged items and today&apos;s active tasks in 1 click.
              </p>
            </div>

            <div className="card card-hover p-6 space-y-3">
              <div className="h-9 w-9 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center font-bold text-sm">
                03
              </div>
              <h3 className="text-base font-semibold">Zero-Friction Azure DevOps / GitHub Sync</h3>
              <p className="text-xs text-muted leading-relaxed">
                Syncs assigned user stories, tasks, and bug tickets automatically through company Entra ID OAuth tokens without manual data entry.
              </p>
            </div>

            <div className="card card-hover p-6 space-y-3">
              <div className="h-9 w-9 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-sm">
                04
              </div>
              <h3 className="text-base font-semibold">Fair &amp; Objective Performance Reviews</h3>
              <p className="text-xs text-muted leading-relaxed">
                Quarterly reviews become stress-free. Pull complete data on shipped stories, critical fixes, and blockers without digging through months of git logs.
              </p>
            </div>

            <div className="card card-hover p-6 space-y-3">
              <div className="h-9 w-9 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-sm">
                05
              </div>
              <h3 className="text-base font-semibold">Velocity &amp; Streak Metrics</h3>
              <p className="text-xs text-muted leading-relaxed">
                Visual 365-day contribution heatmaps, weekly recap trends, and repository workload analytics give developers and team leads clear visibility.
              </p>
            </div>

            <div className="card card-hover p-6 space-y-3">
              <div className="h-9 w-9 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-sm">
                06
              </div>
              <h3 className="text-base font-semibold">AI IDE Pair Programming (MCP)</h3>
              <p className="text-xs text-muted leading-relaxed">
                Cursor, VS Code, and Claude can query past architecture decisions in real-time as developers write code, avoiding repeat mistakes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ────────────────── Security & Governance Strip ────────────────── */}
      <section id="security" className="py-16 border-t border-border-soft bg-surface-2/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="panel p-8 sm:p-10 border-accent/20 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-accent font-semibold">
                  Enterprise Security &amp; Compliance
                </span>
                <h3 className="text-2xl font-bold tracking-tight text-foreground mt-1">
                  Private, Isolated &amp; Company-Governed
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Zero External Data Leaks</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-muted pt-2 border-t border-border-soft">
              <div>
                <strong className="text-foreground block mb-1">🔐 Corporate SSO Authentication</strong>
                Integrated with Microsoft Entra ID (Azure AD) and GitHub Enterprise for centralized access management.
              </div>
              <div>
                <strong className="text-foreground block mb-1">🛡️ Scoped API Key Governance</strong>
                Engineers generate SHA-256 hashed personal access keys for IDE MCP clients with instant 1-click revocation.
              </div>
              <div>
                <strong className="text-foreground block mb-1">🏢 VPC Data Isolation</strong>
                All vector embeddings and Neo4j knowledge graphs reside entirely inside your dedicated PostgreSQL database.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ────────────────── Bottom CTA Band ────────────────── */}
      <section className="py-16 border-t border-border-soft bg-gradient-to-br from-accent/10 via-surface to-accent-2/10">
        <div className="mx-auto max-w-4xl px-4 text-center space-y-6">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
            Ready to log today&apos;s progress?
          </h2>
          <p className="text-sm text-muted max-w-xl mx-auto">
            Take 30 seconds to write what you built today. Your future self and team will thank you.
          </p>
          <div className="pt-2 flex justify-center gap-4">
            <Link
              href="/today"
              className="btn-primary px-8 py-3.5 text-sm font-bold shadow-xl hover:scale-[1.02] transition-all"
            >
              Open Daily Logger
            </Link>
          </div>
        </div>
      </section>

      {/* ────────────────── Footer ────────────────── */}
      <footer className="border-t border-border-soft bg-surface py-8 text-xs text-muted">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-lg bg-accent flex items-center justify-center text-xs font-bold text-white font-mono">
              DL
            </div>
            <span className="font-semibold text-foreground">DevLogger</span>
            <span>— Enterprise Engineering Intelligence</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/today" className="hover:text-foreground">Today Logger</Link>
            <Link href="/dashboard" className="hover:text-foreground">Dashboard</Link>
            <Link href="/stats" className="hover:text-foreground">Velocity Heatmap</Link>
            <Link href="/mcp" className="hover:text-foreground">MCP IDE Setup</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
