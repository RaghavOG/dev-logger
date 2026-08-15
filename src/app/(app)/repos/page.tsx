import { ReposView } from "@/components/repos-view";

export const metadata = {
  title: "Tracked Repositories",
  description: "Repository activity, linked daily logs, notes, and work item assignments.",
};

export default function ReposPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <ReposView />
    </div>
  );
}
