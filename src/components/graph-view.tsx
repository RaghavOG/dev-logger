"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { api } from "@/lib/api-client";
import type { GraphDataDto } from "@/types/api";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), {
  ssr: false,
  loading: () => <p className="text-sm text-muted">Loading graph…</p>,
});

const LABEL_COLORS: Record<string, string> = {
  Developer: "#6d7cff",
  Repo: "#4ade80",
  WorkItem: "#f87171",
  LogEntry: "#fbbf24",
  Note: "#38bdf8",
  Tag: "#a78bfa",
};

export function GraphView() {
  const [graph, setGraph] = useState<GraphDataDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [width, setWidth] = useState(800);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<GraphDataDto>("/api/graph")
      .then(setGraph)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load graph"));
  }, []);

  useEffect(() => {
    const measure = () =>
      setWidth(containerRef.current?.clientWidth ?? 800);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  if (error) {
    return (
      <div className="card p-8 text-center text-sm text-muted">
        <p className="mb-1 font-medium text-foreground">Graph unavailable</p>
        <p>{error}</p>
        <p className="mt-2">
          Configure <code className="font-mono">NEO4J_URI</code>,{" "}
          <code className="font-mono">NEO4J_USERNAME</code> and{" "}
          <code className="font-mono">NEO4J_PASSWORD</code> to enable the
          knowledge graph.
        </p>
      </div>
    );
  }

  if (!graph) return <div className="skeleton h-[600px]" />;

  if (graph.nodes.length === 0) {
    return (
      <div className="card p-8 text-center text-sm text-muted">
        The graph is empty. Log some work first — every log, note, repo and
        work item becomes a node.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-4">
        {Object.entries(LABEL_COLORS).map(([label, color]) => (
          <span key={label} className="flex items-center gap-2 text-xs text-muted">
            <span
              className="inline-block h-3 w-3 rounded-full"
              style={{ backgroundColor: color }}
            />
            {label}
          </span>
        ))}
      </div>

      <div ref={containerRef} className="card animate-scale-in overflow-hidden">
        <ForceGraph2D
          graphData={graph}
          width={width}
          height={600}
          backgroundColor="#12151d"
          nodeLabel={(node) => {
            const n = node as unknown as GraphDataDto["nodes"][number];
            return `${n.label}: ${n.name}`;
          }}
          nodeCanvasObject={(node, ctx, globalScale) => {
            const n = node as unknown as GraphDataDto["nodes"][number] & {
              x: number;
              y: number;
            };
            const color = LABEL_COLORS[n.label] ?? "#8b93a7";
            const radius = n.label === "Developer" ? 8 : n.label === "Repo" ? 6 : 4;

            ctx.beginPath();
            ctx.arc(n.x, n.y, radius, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();

            if (globalScale > 1.2 || ["Developer", "Repo"].includes(n.label)) {
              const fontSize = 11 / globalScale;
              ctx.font = `${fontSize}px sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "top";
              ctx.fillStyle = "#8b93a7";
              const text =
                n.name.length > 28 ? `${n.name.slice(0, 28)}…` : n.name;
              ctx.fillText(text, n.x, n.y + radius + 2);
            }
          }}
          linkColor={() => "#262b3a"}
          linkDirectionalArrowLength={3}
          linkDirectionalArrowRelPos={1}
          linkLabel={(link) => (link as { type?: string }).type ?? ""}
          cooldownTicks={100}
        />
      </div>

      <p className="mt-3 text-xs text-muted">
        {graph.nodes.length} nodes · {graph.links.length} relationships. Hover
        a node for details, drag to rearrange, scroll to zoom.
      </p>
    </div>
  );
}
