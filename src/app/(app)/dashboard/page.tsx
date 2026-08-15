import { DashboardView } from "@/components/dashboard-view";

export const metadata = {
  title: "Velocity Dashboard",
  description: "Your engineering activity, repos, and recent logs at a glance.",
};

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 text-2xl font-semibold">Dashboard</h1>
      <p className="mb-6 text-sm text-muted">
        Your work at a glance — activity, repos, and recent logs.
      </p>
      <DashboardView />
    </div>
  );
}
