"use client";

import React, { useState, useEffect } from "react";
import { getOpenApiSpec } from "@/lib/openapi";
import { copyToClipboard } from "@/lib/clipboard";
import { useToast } from "@/components/toast-provider";

export default function ApiDocsPage() {
  const { showToast } = useToast();
  const spec = getOpenApiSpec();
  const [activeTag, setActiveTag] = useState<string>("All");
  const [selectedEndpoint, setSelectedEndpoint] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const paths = Object.entries(spec.paths);
  const tags = ["All", ...spec.tags.map((t) => t.name)];

  const copyText = async (text: string, label: string) => {
    const ok = await copyToClipboard(text);
    if (!ok) {
      showToast(`Failed to copy ${label}`, "error");
      return;
    }
    setCopied(label);
    showToast(`${label} copied!`, "success");
    setTimeout(() => setCopied(null), 2000);
  };

  const getMethodBadgeClass = (method: string) => {
    switch (method.toUpperCase()) {
      case "GET":
        return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
      case "POST":
        return "bg-sky-500/15 text-sky-400 border-sky-500/30";
      case "PUT":
        return "bg-amber-500/15 text-amber-400 border-amber-500/30";
      case "DELETE":
        return "bg-rose-500/15 text-red-400 border-rose-500/30";
      default:
        return "bg-surface-2 text-muted border-border-soft";
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-soft pb-5">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-soft px-3 py-0.5 text-xs text-accent font-semibold mb-1">
            <span>⚡ OpenAPI 3.1.0 Interactive Explorer</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            REST API &amp; Swagger Reference
          </h1>
          <p className="text-xs text-muted max-w-xl">
            Live interactive documentation for DevLogger REST endpoints. Authenticate via Session Cookie or <code>x-api-key</code>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/api/openapi"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost py-1.5 px-3 text-xs flex items-center gap-1 border border-border-soft font-mono"
          >
            <span>openapi.json ↗</span>
          </a>
          <a
            href="/devlogger.postman_collection.json"
            download
            className="btn-primary py-1.5 px-3.5 text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <span>Postman Collection</span>
          </a>
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="flex flex-wrap gap-1.5 border-b border-border-soft pb-3">
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => setActiveTag(tag)}
            className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
              activeTag === tag
                ? "bg-accent text-white shadow-sm font-semibold"
                : "bg-surface-2 text-muted hover:text-foreground"
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Endpoints List */}
      <div className="space-y-4">
        {paths.map(([pathName, methods]) => {
          return Object.entries(methods).map(([method, op]: [string, any]) => {
            const isMatch =
              activeTag === "All" || (op.tags && op.tags.includes(activeTag));
            if (!isMatch) return null;

            const endpointKey = `${method.toUpperCase()}:${pathName}`;
            const isExpanded = selectedEndpoint === endpointKey;

            return (
              <div
                key={endpointKey}
                className="card border border-border-soft overflow-hidden transition-all duration-200"
              >
                {/* Endpoint Header Row */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedEndpoint(isExpanded ? null : endpointKey)}
                  onKeyDown={(e) => e.key === "Enter" && setSelectedEndpoint(isExpanded ? null : endpointKey)}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 cursor-pointer hover:bg-surface-2/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border uppercase shrink-0 ${getMethodBadgeClass(
                        method
                      )}`}
                    >
                      {method}
                    </span>
                    <span className="font-mono text-xs font-semibold text-foreground truncate">
                      {pathName}
                    </span>
                    <span className="text-xs text-muted hidden md:inline truncate">
                      — {op.summary}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {op.tags?.[0] && (
                      <span className="tag text-[10px] hidden sm:inline">{op.tags[0]}</span>
                    )}
                    <span className="text-xs text-muted font-mono">{isExpanded ? "▲" : "▼"}</span>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="p-5 border-t border-border-soft bg-surface-2/20 space-y-4 text-xs animate-fade-up">
                    <p className="text-muted leading-relaxed">{op.description}</p>

                    {/* Parameters Table */}
                    {op.parameters && op.parameters.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="font-mono text-[11px] font-bold text-foreground uppercase tracking-wider block">
                          Parameters
                        </span>
                        <div className="rounded-lg border border-border-soft bg-surface overflow-x-auto">
                          <table className="w-full text-left font-mono text-[11px]">
                            <thead className="border-b border-border-soft bg-surface-2/60 text-muted">
                              <tr>
                                <th className="p-2">Name</th>
                                <th className="p-2">In</th>
                                <th className="p-2">Type</th>
                                <th className="p-2">Description</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border-soft text-foreground">
                              {op.parameters.map((p: any) => (
                                <tr key={p.name}>
                                  <td className="p-2 font-bold text-accent">{p.name}</td>
                                  <td className="p-2 text-muted">{p.in}</td>
                                  <td className="p-2 text-sky-400">{p.schema?.type || "string"}</td>
                                  <td className="p-2 text-muted">{p.description || "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Sample cURL Command */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-bold text-foreground uppercase tracking-wider">
                          Sample cURL
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              `curl -X ${method.toUpperCase()} "http://localhost:3000${pathName}" \\\n  -H "x-api-key: dl_live_your_api_key_here" \\\n  -H "Content-Type: application/json"`,
                              "cURL"
                            )
                          }
                          className="btn-ghost py-0.5 px-2 text-[10px]"
                        >
                          {copied === "cURL" ? "Copied! ✓" : "Copy cURL"}
                        </button>
                      </div>
                      <pre className="rounded-lg bg-surface p-3 font-mono text-[11px] text-foreground border border-border-soft overflow-x-auto">
{`curl -X ${method.toUpperCase()} "http://localhost:3000${pathName}" \\
  -H "x-api-key: dl_live_your_api_key_here" \\
  -H "Content-Type: application/json"`}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          });
        })}
      </div>
    </div>
  );
}
