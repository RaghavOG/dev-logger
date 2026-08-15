import { ReposView } from "@/components/repos-view";

export const metadata = {
  title: "Tracked Repositories",
  description: "Repository activity, linked daily logs, notes, and work item assignments.",
};

export default function ReposPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-2xl font-semibold">Repos</h1>
      <p className="mb-6 text-sm text-muted">
        The repositories you work in. Each repo collects its own logs, notes,
        and work items.
      </p>
      <ReposView />
    </div>
  );
}
