import { StandupView } from "@/components/standup-view";

export const metadata = {
  title: "Morning Standup",
  description: "Auto-compile formatted 3-bullet daily standup from yesterday's logs & active tickets.",
};

export default function StandupPage() {
  return <StandupView />;
}
