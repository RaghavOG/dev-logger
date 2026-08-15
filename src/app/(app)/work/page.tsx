import { MyWorkView } from "@/components/my-work-view";

export const metadata = {
  title: "Work Items & Tickets",
  description: "Synced Azure DevOps user stories, bugs, tasks, and GitHub issues.",
};

export default function MyWorkPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <MyWorkView />
    </div>
  );
}
