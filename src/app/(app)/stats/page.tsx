import { StatsView } from "@/components/stats-view";

export const metadata = {
  title: "Activity Heatmap & Velocity",
  description: "365-day contribution heatmap, streaks, and repository velocity metrics.",
};

export default function StatsPage() {
  return (
    <div className="mx-auto max-w-5xl w-full overflow-x-hidden">
      <StatsView />
    </div>
  );
}
