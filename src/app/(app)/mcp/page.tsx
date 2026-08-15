import { Suspense } from "react";
import { McpView } from "@/components/mcp-view";

export default function McpPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<div className="skeleton mx-auto h-40 w-full rounded-xl" />}>
        <McpView />
      </Suspense>
    </div>
  );
}
