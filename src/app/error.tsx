"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [showTrace, setShowTrace] = useState(false);

  useEffect(() => {
    // Log error to console for debugging
    console.error("Runtime error caught by DevLogger Error Boundary:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center select-none selection:bg-accent/20">
      {/* Ambient background glow */}
      <div className="absolute -z-10 h-80 w-80 rounded-full bg-red-500/10 blur-[120px]" />

      <div className="card animate-scale-in max-w-lg w-full p-8 md:p-10 border-red-500/30 shadow-2xl relative overflow-hidden">
        {/* Terminal Header */}
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-border-soft text-xs text-muted font-mono">
          <div className="flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-red-500/80 inline-block" />
            <span className="h-3 w-3 rounded-full bg-amber-500/80 inline-block" />
            <span className="h-3 w-3 rounded-full bg-emerald-500/80 inline-block" />
          </div>
          <span className="text-red-400 font-bold">STATUS 500 · CRITICAL_SUCCESS</span>
        </div>

        {/* Big Glitchy Icon */}
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500 to-amber-500 text-3xl font-black text-white shadow-xl">
          💥
        </div>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Unexpected Feature Encountered
        </h1>

        <p className="mt-3 text-xs sm:text-sm text-muted leading-relaxed">
          Congratulations! You triggered an edge-case so rare that our AI is currently questioning its own training weights. We have already logged this to blame the intern on Monday.
        </p>

        {/* Error Details Box */}
        <div className="my-6 text-left rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-xs font-mono text-foreground space-y-2">
          <div className="flex items-center justify-between text-muted">
            <span className="text-red-400 font-semibold">Error Message:</span>
            {error.digest && <span className="text-[10px]">Digest: {error.digest}</span>}
          </div>
          <p className="text-red-300 break-words font-semibold">
            {error.message || "An anonymous null pointer escaped from the heap."}
          </p>

          <button
            type="button"
            onClick={() => setShowTrace(!showTrace)}
            className="text-[11px] text-accent hover:underline pt-1 block"
          >
            {showTrace ? "▲ Hide Technical Chaos" : "▼ Inspect Technical Chaos"}
          </button>

          {showTrace && (
            <pre className="mt-2 max-h-36 overflow-auto rounded bg-surface-2 p-2 text-[10px] text-muted whitespace-pre-wrap">
              {error.stack || "Stack trace vanished into /dev/null."}
            </pre>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="btn-primary w-full sm:w-auto px-6 py-2.5 text-sm font-semibold bg-gradient-to-r from-red-500 to-amber-500 shadow-red-500/20"
          >
            <span>Try Again (Cross Fingers 🤞)</span>
          </button>

          <Link
            href="/"
            className="btn-ghost w-full sm:w-auto px-5 py-2.5 text-sm font-medium hover:border-accent"
          >
            <span>Escape to Safety</span>
          </Link>
        </div>
      </div>

      <footer className="mt-8 text-xs text-muted font-mono">
        DevLogger · Tip: Have you tried turning the cloud off and on again?
      </footer>
    </main>
  );
}
