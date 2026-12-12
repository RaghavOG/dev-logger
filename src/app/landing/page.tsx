"use client";

import React, { useState } from "react";
import Link from "next/link";
import { copyToClipboard } from "@/lib/clipboard";
import { ThemeToggle } from "@/components/theme-provider";

export default function LandingPage() {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"ask" | "graph" | "standup">("ask");

  const copyQuickstart = async () => {
    const ok = await copyToClipboard(
      "git clone https://github.com/your-org/dev-logger.git && cd dev-logger && ./dev.sh start"
    );
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-accent/20 transition-colors duration-200">
      {/* ────────────────── Header / Navigation ────────────────── */}
      <header className="sticky top-0 z-50 border-b border-border-soft bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/landing" className="flex items-center gap-2.5">
            <div className="glow flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent-2 text-sm font-bold text-white">
              DL
            </div>
            <span className="text-lg font-bold tracking-tight">
              Dev<span className="text-gradient">Logger</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm text-muted transition-colors hover:text-foreground">
              Features
            </a>
            <a href="#how-it-works" className="text-sm text-muted transition-colors hover:text-foreground">
              How it works
            </a>
            <a href="#graph" className="text-sm text-muted transition-colors hover:text-foreground">
              Knowledge Graph
            </a>
            <a href="#quickstart" className="text-sm text-muted transition-colors hover:text-foreground">
              Quickstart
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle collapsed />
            <Link
              href="/"
              className="btn-primary px-4 py-2 text-xs font-semibold sm:text-sm"
            >
              <span>Launch App</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>
      </header>

      {/* ────────────────── Hero Section ────────────────── */}
      <section className="relative overflow-hidden pt-16 pb-20 md:pt-24 md:pb-32">
        {/* Glow ambient meshes */}
        <div className="absolute top-1/4 left-1/2 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-accent/15 blur-[120px]" />
        <div className="absolute top-1/3 right-1/4 -z-10 h-80 w-80 rounded-full bg-accent-2/10 blur-[100px]" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3.5 py-1 text-xs text-accent mb-6 shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
                Open Source · Self-Hosted · AI-Native
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl md:text-7xl leading-[1.08]">
              Your Personal Work Journal &amp;{" "}
              <span className="text-gradient block mt-1">
                Developer Knowledge Graph.
              </span>
            </h1>

            {/* Subheading */}
            <p className="mt-6 text-base sm:text-lg md:text-xl text-muted leading-relaxed max-w-3xl mx-auto">
              Log what you build in <strong className="text-foreground">under 30 seconds</strong>. Automatically sync assigned issues and repos from GitHub or Azure DevOps, and months later query your past engineering context with <strong className="text-accent">citation-backed AI</strong>.
            </p>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/"
                className="btn-primary px-7 py-3.5 text-sm font-bold shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <span>Get Started Free</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                  <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>

              <a
                href="#quickstart"
                className="btn-ghost px-6 py-3.5 text-sm font-bold text-foreground hover:bg-surface-2 transition-all"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-accent">
                  <polyline points="4 17 10 11 4 5" />
                  <line x1="12" y1="19" x2="20" y2="19" />
                </svg>
                <span>Self-Host in 1 min</span>
              </a>
            </div>

            {/* Micro Feature Proof Strip */}
            <div className="mt-10 flex flex-wrap justify-center items-center gap-x-8 gap-y-2 text-xs font-mono text-muted">
              <span className="flex items-center gap-1.5">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-3.5 w-3.5 text-emerald-400">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                100% Local &amp; Private
              </span>
              <span className="flex items-center gap-1.5">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-3.5 w-3.5 text-emerald-400">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Instant Daily Standups
              </span>
              <span className="flex items-center gap-1.5">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-3.5 w-3.5 text-emerald-400">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Interactive Neo4j Graph
              </span>
            </div>
          </div>

          {/* ────────────────── Interactive App Window Mockup ────────────────── */}
          <div className="mt-14 max-w-5xl mx-auto">
            <div className="rounded-2xl border border-border-soft bg-surface/90 backdrop-blur-xl shadow-2xl overflow-hidden">
              {/* Window Titlebar */}
              <div className="bg-surface-2 px-4 py-3 border-b border-border-soft flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="h-3 w-3 rounded-full bg-red-500/80" />
                    <div className="h-3 w-3 rounded-full bg-amber-500/80" />
                    <div className="h-3 w-3 rounded-full bg-emerald-500/80" />
                  </div>
                  <span className="ml-2 font-mono text-xs text-muted border-l border-border-soft pl-3">
                    devlogger.local:3000
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab("ask")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      activeTab === "ask" ? "bg-accent-soft text-accent" : "text-muted hover:text-foreground"
                    }`}
                  >
                    Ask AI
                  </button>
                  <button
                    onClick={() => setActiveTab("graph")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      activeTab === "graph" ? "bg-accent-soft text-accent" : "text-muted hover:text-foreground"
                    }`}
                  >
                    Graph
                  </button>
                  <button
                    onClick={() => setActiveTab("standup")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      activeTab === "standup" ? "bg-accent-soft text-accent" : "text-muted hover:text-foreground"
                    }`}
                  >
                    Standup
                  </button>
                </div>
              </div>

              {/* Window Body Simulation */}
              <div className="p-6 min-h-[340px] flex flex-col justify-center">
                {activeTab === "ask" && (
                  <div className="space-y-4 max-w-2xl mx-auto w-full animate-fade-up">
                    <div className="flex items-start gap-3">
                      <div className="h-7 w-7 rounded-full bg-surface-2 border border-border-soft flex items-center justify-center text-xs font-bold text-muted shrink-0">
                        You
                      </div>
                      <div className="rounded-xl border border-border-soft bg-surface-2/60 px-4 py-2.5 text-sm">
                        How did we resolve the token expiry bug in the auth service last month?
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="h-7 w-7 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center text-xs font-bold text-accent shrink-0">
                        AI
                      </div>
                      <div className="rounded-xl border border-accent/20 bg-accent-soft/40 p-4 text-sm space-y-2 text-foreground">
                        <p>
                          On <strong>July 18</strong>, you fixed the JWT token expiry in repo <code>auth-service</code> by adding an automatic refresh window before session timeout.
                        </p>
                        <div className="pt-2 flex flex-wrap gap-2 text-xs">
                          <span className="tag border-accent/40 bg-accent-soft text-accent">
                            📄 Citation: LogEntry #24 (auth-service)
                          </span>
                          <span className="tag border-accent/40 bg-accent-soft text-accent">
                            🎫 PR #142 (fix refresh backoff)
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "graph" && (
                  <div className="text-center py-8 space-y-4 animate-fade-up">
                    <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-accent-soft text-accent border border-accent/30 mx-auto">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-8 w-8">
                        <circle cx="6" cy="6" r="2.5" />
                        <circle cx="18" cy="8" r="2.5" />
                        <circle cx="12" cy="18" r="2.5" />
                        <path d="M8.2 7.2l7.3 0.5M7.2 8.2l3.6 7.6M16.8 10.2l-3.4 5.8" strokeLinecap="round" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold">Interactive 2D Knowledge Graph (Neo4j)</h3>
                    <p className="text-sm text-muted max-w-md mx-auto">
                      Visualizes nodes and relations: <code>Developer → Repo → WorkItem → LogEntry → Note → Tag</code>.
                    </p>
                    <div className="flex justify-center gap-3 text-xs font-mono">
                      <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-indigo-400">12 Repos</span>
                      <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-emerald-400">84 Logs</span>
                      <span className="rounded-md border border-purple-500/30 bg-purple-500/10 px-2 py-1 text-purple-400">32 Work Items</span>
                    </div>
                  </div>
                )}

                {activeTab === "standup" && (
                  <div className="max-w-xl mx-auto w-full p-4 rounded-xl border border-border-soft bg-surface-2/40 animate-fade-up space-y-3 text-sm">
                    <div className="flex items-center justify-between border-b border-border-soft pb-2">
                      <span className="font-semibold text-xs uppercase tracking-wider text-muted">Daily Standup</span>
                      <span className="tag text-[10px] text-emerald-400 bg-emerald-500/10 border-emerald-500/30">Auto-Generated</span>
                    </div>
                    <div className="space-y-1.5 text-xs text-muted">
                      <p><strong className="text-foreground">Yesterday:</strong> Merged PR #88 in <code>payment-gateway</code> and fixed Redis timeout in <code>auth-service</code>.</p>
                      <p><strong className="text-foreground">Today:</strong> Working on Azure DevOps sync and unit test coverage.</p>
                      <p><strong className="text-foreground">Blockers:</strong> None.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ────────────────── Comparison Strip ────────────────── */}
      <section className="border-y border-border-soft bg-surface-2/30 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-xs font-mono uppercase tracking-widest text-muted mb-8">
            Why engineers prefer DevLogger over traditional tools
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div className="panel p-5">
              <h3 className="text-sm font-semibold text-red-400 flex items-center gap-2">
                <span>❌</span> Jira / ADO Alone
              </h3>
              <p className="mt-2 text-xs text-muted leading-relaxed">
                Bloated, slow, and designed for project managers rather than personal engineering recall and day-to-day context.
              </p>
            </div>
            <div className="panel p-5">
              <h3 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
                <span>⚠️</span> Notion / Generic Docs
              </h3>
              <p className="mt-2 text-xs text-muted leading-relaxed">
                Manual overhead, requires constant structural formatting, and lacks native git/ticket syncing and graph intelligence.
              </p>
            </div>
            <div className="panel p-5 border-accent/40 bg-accent-soft/20">
              <h3 className="text-sm font-semibold text-accent flex items-center gap-2">
                <span>✨</span> DevLogger
              </h3>
              <p className="mt-2 text-xs text-foreground leading-relaxed">
                30-second logging, zero manual ticket entry, automatic vector embeddings, Neo4j graph, and citation-backed AI recall.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ────────────────── Features Grid ────────────────── */}
      <section id="features" className="py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-mono uppercase tracking-widest text-accent mb-3">
              Capabilities
            </h2>
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Everything you need to retain and query engineering context.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Feature 1 */}
            <div className="card card-hover p-6">
              <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-4">
                ⏱️
              </div>
              <h3 className="text-base font-semibold">30-Second Daily Work Log</h3>
              <p className="mt-2 text-xs text-muted leading-relaxed">
                Minimalist, distraction-free logging interface designed to capture daily progress before mental context is lost.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="card card-hover p-6">
              <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-4">
                🧠
              </div>
              <h3 className="text-base font-semibold">Ask AI (Dual RAG Retrieval)</h3>
              <p className="mt-2 text-xs text-muted leading-relaxed">
                Combines dense vector embeddings with structured SQL statistics to answer questions grounded in your historical logs with citations.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="card card-hover p-6">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
                🕸️
              </div>
              <h3 className="text-base font-semibold">Neo4j Knowledge Graph</h3>
              <p className="mt-2 text-xs text-muted leading-relaxed">
                Visualizes interconnected relationships between repos, work items, daily entries, tags, and runbooks with live 2D physics.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="card card-hover p-6">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mb-4">
                🔄
              </div>
              <h3 className="text-base font-semibold">1-Click Auto-Sync</h3>
              <p className="mt-2 text-xs text-muted leading-relaxed">
                Reuses your sign-in OAuth token to pull assigned GitHub issues and Azure DevOps work items with complete descriptions.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="card card-hover p-6">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
                📋
              </div>
              <h3 className="text-base font-semibold">Standup Assistant &amp; Recaps</h3>
              <p className="mt-2 text-xs text-muted leading-relaxed">
                One-click morning standup generation and weekly contribution metrics designed for seamless sprint reporting and appraisals.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="card card-hover p-6">
              <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-4">
                ⌨️
              </div>
              <h3 className="text-base font-semibold">Command Palette (⌘K)</h3>
              <p className="mt-2 text-xs text-muted leading-relaxed">
                Global keyboard-first navigation to quickly jump across repos, search past logs, trigger syncs, and toggle themes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ────────────────── How It Works ────────────────── */}
      <section id="how-it-works" className="border-t border-border-soft bg-surface-2/20 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-mono uppercase tracking-widest text-accent mb-3">
              Workflow
            </h2>
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              From daily logging to effortless recall.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="panel p-6 space-y-3">
              <div className="h-8 w-8 rounded-lg bg-accent text-white flex items-center justify-center font-bold text-sm">
                1
              </div>
              <h3 className="text-base font-semibold">Log in 30 Seconds</h3>
              <p className="text-xs text-muted leading-relaxed">
                Add a quick summary of what you did on the Today page, or hit 1-click sync to import your assigned tickets.
              </p>
            </div>

            <div className="panel p-6 space-y-3">
              <div className="h-8 w-8 rounded-lg bg-accent text-white flex items-center justify-center font-bold text-sm">
                2
              </div>
              <h3 className="text-base font-semibold">Auto-Ingest &amp; Graph</h3>
              <p className="text-xs text-muted leading-relaxed">
                DevLogger computes vector embeddings in PostgreSQL and mirrors entities into an idempotent Neo4j graph in real-time.
              </p>
            </div>

            <div className="panel p-6 space-y-3">
              <div className="h-8 w-8 rounded-lg bg-accent text-white flex items-center justify-center font-bold text-sm">
                3
              </div>
              <h3 className="text-base font-semibold">Query Anything Later</h3>
              <p className="text-xs text-muted leading-relaxed">
                Months later, ask questions in plain English or search semantically. Every answer cites the exact log entry and ticket.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ────────────────── Quickstart / Self-Host ────────────────── */}
      <section id="quickstart" className="py-20 md:py-28">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-xs font-mono uppercase tracking-widest text-accent mb-3">
            Developer Setup
          </h2>
          <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Run locally in 60 seconds with Docker.
          </p>
          <p className="mt-4 text-sm text-muted">
            All databases (PostgreSQL &amp; Neo4j) are 100% self-contained and isolated.
          </p>

          <div className="mt-8 rounded-2xl border border-border-soft bg-surface-2 p-4 text-left font-mono text-xs relative group">
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-border-soft text-muted">
              <span>Terminal (macOS / Linux)</span>
              <button
                type="button"
                onClick={copyQuickstart}
                className="btn-ghost py-1 px-2.5 text-xs text-accent hover:border-accent"
              >
                {copied ? "Copied! ✓" : "Copy Command"}
              </button>
            </div>
            <p className="text-foreground leading-relaxed">
              git clone https://github.com/your-org/dev-logger.git<br />
              cd dev-logger &amp;&amp; ./dev.sh start
            </p>
          </div>
        </div>
      </section>

      {/* ────────────────── Call to Action Band ────────────────── */}
      <section className="relative overflow-hidden border-t border-border-soft bg-gradient-to-br from-accent/10 via-surface to-accent-2/10 py-16">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Ready to upgrade your developer workflow?
          </h2>
          <p className="mt-4 text-sm text-muted max-w-xl mx-auto">
            Join developers who never lose context, forget past bug fixes, or stress over daily standup notes.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link
              href="/"
              className="btn-primary px-8 py-3.5 text-sm font-bold shadow-xl hover:scale-[1.02] transition-all"
            >
              Launch DevLogger Now
            </Link>
          </div>
        </div>
      </section>

      {/* ────────────────── Footer ────────────────── */}
      <footer className="border-t border-border-soft bg-surface py-10 text-xs text-muted">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-lg bg-accent flex items-center justify-center text-xs font-bold text-white">
              DL
            </div>
            <span className="font-semibold text-foreground">DevLogger</span>
            <span>— AI-Native Personal Work Journal</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/" className="hover:text-foreground">App</Link>
            <Link href="/signin" className="hover:text-foreground">Sign In</Link>
            <a href="#quickstart" className="hover:text-foreground">Quickstart</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
