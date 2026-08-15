import { SearchPanel } from "@/components/search-panel";

export const metadata = {
  title: "Semantic Search",
  description: "Dense vector and keyword search across your logs, notes, and imported work items.",
};

export default function SearchPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-soft px-3 py-0.5 text-xs text-accent font-semibold mb-1">
          <span>⚡ pgvector 1536-dim Embedding Search</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Global Semantic Search
        </h1>
        <p className="text-xs text-muted max-w-xl">
          Natural language and dense vector lookup across past daily logs, architectural RFC notes, Azure DevOps tickets, and Git PRs.
        </p>
      </div>

      <SearchPanel />
    </div>
  );
}
