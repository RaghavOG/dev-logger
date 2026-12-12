"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { api } from "@/lib/api-client";
import type { GraphDataDto } from "@/types/api";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), {
  ssr: false,
  loading: () => (
    <div className="skeleton h-[650px] w-full flex items-center justify-center text-xs text-muted">
      Loading Force Graph…
    </div>
  ),
});

const LABEL_COLORS: Record<string, string> = {
  Developer: "#818cf8",
  Repo: "#34d399",
  WorkItem: "#f87171",
  LogEntry: "#fbbf24",
  Note: "#38bdf8",
  Tag: "#c084fc",
};

export function GraphView() {
  const [graph, setGraph] = useState<GraphDataDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [width, setWidth] = useState(800);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLabelFilter, setSelectedLabelFilter] = useState<string>("ALL");
  const [selectedRepoFilter, setSelectedRepoFilter] = useState<string>("ALL");
  const [particlesEnabled, setParticlesEnabled] = useState(true);
  const [labelsAlwaysOn, setLabelsAlwaysOn] = useState(false);
  const [selectedNode, setSelectedNode] = useState<GraphDataDto["nodes"][number] | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fgRef = useRef<any>(null);

  useEffect(() => {
    api<GraphDataDto>("/api/graph")
      .then(setGraph)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load graph"));
  }, []);

  useEffect(() => {
    const measure = () => setWidth(containerRef.current?.clientWidth ?? 800);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Collect all available repos in graph for dropdown
  const repoNames = useMemo(() => {
    if (!graph) return [];
    return graph.nodes.filter((n) => n.label === "Repo").map((n) => n.name);
  }, [graph]);

  // Filtered graph data based on HUD controls
  const filteredData = useMemo(() => {
    if (!graph) return { nodes: [], links: [] };

    let nodes = graph.nodes;
    if (selectedLabelFilter !== "ALL") {
      nodes = nodes.filter((n) => n.label === selectedLabelFilter || n.label === "Developer");
    }

    const nodeIds = new Set(nodes.map((n) => n.id));
    const links = graph.links.filter(
      (l) =>
        nodeIds.has(typeof l.source === "object" ? (l.source as { id: string }).id : l.source) &&
        nodeIds.has(typeof l.target === "object" ? (l.target as { id: string }).id : l.target)
    );

    return { nodes, links };
  }, [graph, selectedLabelFilter]);

  // Handle live search node jump
  const handleSearchJump = (query: string) => {
    setSearchQuery(query);
    if (!query.trim() || !fgRef.current || !graph) return;

    const match = graph.nodes.find((n) =>
      n.name.toLowerCase().includes(query.toLowerCase())
    );
    if (match && typeof (match as { x?: number }).x === "number") {
      const nodeWithCoords = match as unknown as { x: number; y: number };
      fgRef.current.centerAt(nodeWithCoords.x, nodeWithCoords.y, 800);
      fgRef.current.zoom(2.5, 800);
      setSelectedNode(match);
    }
  };

  const handleResetView = () => {
    if (fgRef.current) {
      fgRef.current.zoomToFit(400, 50);
      setSelectedNode(null);
      setSearchQuery("");
    }
  };

  if (error) {
    return (
      <div className="card p-8 text-center text-sm text-muted">
        <p className="mb-1 font-medium text-foreground">Graph unavailable</p>
        <p>{error}</p>
        <p className="mt-2 text-xs">
          Configure <code className="font-mono">NEO4J_URI</code>, <code className="font-mono">NEO4J_USER</code> and <code className="font-mono">NEO4J_PASSWORD</code> in your environment.
        </p>
      </div>
    );
  }

  if (!graph) return <div className="skeleton h-[650px] w-full rounded-2xl" />;

  if (graph.nodes.length === 0) {
    return (
      <div className="card p-12 text-center text-sm text-muted space-y-2">
        <p className="text-base font-semibold text-foreground">Your Knowledge Graph is Empty</p>
        <p>Log your daily work, add repositories, and link stories to see relationships form automatically.</p>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-4">
      {/* ────────────────── Floating HUD Control Island ────────────────── */}
      <div className="card p-3 sm:p-4 bg-surface/90 backdrop-blur-xl border-border-soft space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Node Live Search Input */}
          <div className="relative flex-1 max-w-md">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3-3" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              placeholder="Search nodes (e.g. auth-service, #10492, bugfix)..."
              value={searchQuery}
              onChange={(e) => handleSearchJump(e.target.value)}
              className="input w-full pl-9 text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-foreground"
              >
                ✕
              </button>
            )}
          </div>

          {/* HUD Quick Actions & Physics Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            {repoNames.length > 0 && (
              <select
                value={selectedRepoFilter}
                onChange={(e) => {
                  setSelectedRepoFilter(e.target.value);
                  if (e.target.value !== "ALL") handleSearchJump(e.target.value);
                }}
                className="select text-xs py-1.5 px-2.5 rounded-lg border-border-soft bg-surface"
              >
                <option value="ALL">All Repositories</option>
                {repoNames.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setParticlesEnabled(!particlesEnabled)}
              className={`btn-ghost py-1.5 px-2.5 text-xs transition-colors ${
                particlesEnabled ? "text-accent font-semibold border-accent/40 bg-accent-soft" : ""
              }`}
              title="Toggle relationship flow particles"
            >
              ⚡ Particles
            </button>

            <button
              type="button"
              onClick={() => setLabelsAlwaysOn(!labelsAlwaysOn)}
              className={`btn-ghost py-1.5 px-2.5 text-xs transition-colors ${
                labelsAlwaysOn ? "text-accent font-semibold border-accent/40 bg-accent-soft" : ""
              }`}
              title="Toggle text labels always visible"
            >
              🏷️ Labels
            </button>

            <button
              type="button"
              onClick={handleResetView}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              Reset View
            </button>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border-soft/60">
          <span className="text-[11px] font-medium text-muted mr-1">Filter Type:</span>
          <button
            type="button"
            onClick={() => setSelectedLabelFilter("ALL")}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              selectedLabelFilter === "ALL"
                ? "bg-accent text-white"
                : "border border-border-soft bg-surface-2 text-muted hover:text-foreground"
            }`}
          >
            All Nodes ({graph.nodes.length})
          </button>
          {Object.entries(LABEL_COLORS).map(([label, color]) => {
            const count = graph.nodes.filter((n) => n.label === label).length;
            if (count === 0) return null;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setSelectedLabelFilter(label)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium flex items-center gap-1.5 transition-colors ${
                  selectedLabelFilter === label
                    ? "bg-surface text-foreground border border-accent/50 shadow-sm"
                    : "border border-border-soft bg-surface-2 text-muted hover:text-foreground"
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                <span>{label}</span>
                <span className="text-[10px] opacity-75 font-mono">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ────────────────── Main Force Graph Canvas Container ────────────────── */}
      <div
        ref={containerRef}
        className="card relative w-full min-w-0 max-w-full overflow-hidden border-border-soft bg-[#0b0f17] shadow-2xl"
      >
        <ForceGraph2D
          ref={fgRef}
          graphData={filteredData}
          width={width}
          height={620}
          backgroundColor="#0b0f17"
          nodeLabel={(node) => {
            const n = node as unknown as GraphDataDto["nodes"][number];
            const esc = (s: string) =>
              s
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#39;");
            return `<div class="p-1.5 text-xs font-sans font-medium text-white bg-black/80 rounded border border-white/20">${esc(n.label)}: <strong>${esc(n.name)}</strong></div>`;
          }}
          onNodeClick={(node) => {
            const n = node as unknown as GraphDataDto["nodes"][number];
            setSelectedNode(n);
          }}
          nodeCanvasObject={(node, ctx, globalScale) => {
            const n = node as unknown as GraphDataDto["nodes"][number] & {
              x: number;
              y: number;
            };
            const isSelected = selectedNode?.id === n.id;
            const isMatchingSearch =
              searchQuery.trim() !== "" &&
              n.name.toLowerCase().includes(searchQuery.toLowerCase());

            const color = LABEL_COLORS[n.label] ?? "#8b93a7";
            const radius = n.label === "Developer" ? 9 : n.label === "Repo" ? 7 : 5;

            // Highlight ring for search or click selection
            if (isSelected || isMatchingSearch) {
              ctx.beginPath();
              ctx.arc(n.x, n.y, radius + 4, 0, 2 * Math.PI);
              ctx.strokeStyle = isSelected ? "#a78bfa" : "#38bdf8";
              ctx.lineWidth = 2;
              ctx.stroke();
            }

            ctx.beginPath();
            ctx.arc(n.x, n.y, radius, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.shadowColor = color;
            ctx.shadowBlur = isSelected ? 12 : 4;
            ctx.fill();
            ctx.shadowBlur = 0;

            // Labels Rendering
            if (labelsAlwaysOn || globalScale > 1.2 || ["Developer", "Repo"].includes(n.label)) {
              const fontSize = Math.max(10 / globalScale, 3);
              ctx.font = `${fontSize}px sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "top";
              ctx.fillStyle = isSelected ? "#ffffff" : "#94a3b8";
              const text = n.name.length > 26 ? `${n.name.slice(0, 26)}…` : n.name;
              ctx.fillText(text, n.x, n.y + radius + 3);
            }
          }}
          linkColor={() => "#1e293b"}
          linkDirectionalArrowLength={3.5}
          linkDirectionalArrowRelPos={1}
          linkDirectionalParticles={particlesEnabled ? 3 : 0}
          linkDirectionalParticleSpeed={0.006}
          linkDirectionalParticleWidth={2}
          linkLabel={(link) => (link as { type?: string }).type ?? ""}
          cooldownTicks={100}
        />

        {/* Selected Node Floating Details Panel */}
        {selectedNode && (
          <div className="absolute bottom-4 right-4 max-w-sm w-full card p-4 bg-surface/95 backdrop-blur-xl border-accent/40 shadow-2xl space-y-2 animate-fade-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: LABEL_COLORS[selectedNode.label] ?? "#888" }}
                />
                <span className="font-mono text-xs font-bold text-accent">{selectedNode.label}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                className="text-muted hover:text-foreground text-xs"
              >
                ✕
              </button>
            </div>
            <p className="text-sm font-semibold text-foreground break-words">{selectedNode.name}</p>
            {selectedNode.meta?.date && (
              <p className="text-[11px] text-muted">Date: {selectedNode.meta.date}</p>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          {filteredData.nodes.length} nodes · {filteredData.links.length} connections rendered
        </span>
        <span>Drag nodes to rearrange · Scroll wheel to zoom</span>
      </div>
    </div>
  );
}
