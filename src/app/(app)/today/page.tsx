import { Suspense } from "react";
import { auth } from "@/auth";
import { DailyLog } from "@/components/daily-log";

export const metadata = {
  title: "Today's Work Journal",
  description: "Log daily engineering work, link tickets, and sync knowledge graph.",
};

export default async function TodayPage() {
  const session = await auth();
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<div className="skeleton h-96 rounded-xl" />}>
        <DailyLog userName={session?.user?.name ?? undefined} />
      </Suspense>
    </div>
  );
}
