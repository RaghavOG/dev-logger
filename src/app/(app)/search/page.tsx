import { SearchPanel } from "@/components/search-panel";

export default function SearchPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-2xl font-semibold">Search</h1>
      <p className="mb-6 text-sm text-muted">
        Semantic search across your logs, notes, and imported work items.
      </p>
      <SearchPanel />
    </div>
  );
}
