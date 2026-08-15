import { Suspense } from "react";
import { AdminView } from "@/components/admin-view";

export const metadata = {
  title: "Admin & LLM Cost Governance — DevLogger",
  description: "Enterprise LLM token cost accounting, quota limits, and user administration.",
};

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="skeleton mx-auto h-40 max-w-6xl rounded-xl" />}>
      <AdminView />
    </Suspense>
  );
}
