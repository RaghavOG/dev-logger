"use client";

import React, { useState } from "react";
import Link from "next/link";

const EXCUSES = [
  "Works on my machine ¯\\_(ツ)_/¯",
  "It's not a bug, it's an undocumented feature.",
  "Git blame says you wrote this route 3 weeks ago.",
  "Must be a DNS issue. It's always DNS.",
  "Our AI queried the Neo4j graph and concluded this page was deleted in a 2 AM refactor.",
  "Someone merged directly to main on a Friday at 6:45 PM.",
  "Have you tried clearing cache and sacrificing a USB drive to the cloud gods?",
  "A junior dev accidentally dropped the table while looking for the coffee machine.",
];

export default function NotFound() {
  const [excuseIndex, setExcuseIndex] = useState(0);

  const nextExcuse = () => {
    setExcuseIndex((prev) => (prev + 1) % EXCUSES.length);
  };

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center select-none selection:bg-accent/20">
      {/* Ambient background glow */}
      <div className="absolute -z-10 h-72 w-72 rounded-full bg-accent/15 blur-[100px]" />

      <div className="card animate-scale-in max-w-lg w-full p-8 md:p-10 border-border-soft shadow-2xl relative overflow-hidden">
        {/* Terminal Header */}
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-border-soft text-xs text-muted font-mono">
          <div className="flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-red-500/80 inline-block" />
            <span className="h-3 w-3 rounded-full bg-amber-500/80 inline-block" />
            <span className="h-3 w-3 rounded-full bg-emerald-500/80 inline-block" />
          </div>
          <span>HTTP 404 · NOT_FOUND</span>
        </div>

        {/* Big Glitchy 404 */}
        <div className="glow mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-accent-2 text-3xl font-black text-white shadow-xl">
          404
        </div>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Page Went for a Standup Meeting
        </h1>

        {/* Sarcastic Excuse Card */}
        <div className="my-6 rounded-xl border border-accent/20 bg-accent-soft/40 p-4 text-sm font-mono text-foreground leading-relaxed">
          <p className="text-xs uppercase tracking-wider text-muted mb-1 font-semibold">
            Official Engineering Reason #{excuseIndex + 1}:
          </p>
          &quot;{EXCUSES[excuseIndex]}&quot;
        </div>

        <p className="text-xs text-muted leading-relaxed mb-8">
          The page you are looking for has either been refactored out of existence, lost in an uncommitted stash, or is currently compiling in an alternate universe.
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="btn-primary w-full sm:w-auto px-6 py-2.5 text-sm font-semibold"
          >
            <span>Return to Safety</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </Link>

          <button
            type="button"
            onClick={nextExcuse}
            className="btn-ghost w-full sm:w-auto px-5 py-2.5 text-sm font-medium hover:border-accent"
          >
            <span>Generate Next Excuse 🎲</span>
          </button>
        </div>
      </div>

      <footer className="mt-8 text-xs text-muted font-mono">
        DevLogger · Error code: <code>ERR_TOO_MUCH_COFFEE</code>
      </footer>
    </main>
  );
}
