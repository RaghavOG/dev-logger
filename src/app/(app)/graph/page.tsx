import { GraphView } from "@/components/graph-view";

export const metadata = {
  title: "Neo4j Knowledge Graph",
  description: "Interactive graph visualizer connecting repos, work items, logs, and tags.",
};

export default function GraphPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-1 text-2xl font-semibold">Knowledge graph</h1>
      <p className="mb-6 text-sm text-muted">
        You, your repos, work items, logs, notes, and tags — and how they
        connect.
      </p>
      <GraphView />
    </div>
  );
}
