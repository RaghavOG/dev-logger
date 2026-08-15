import { Suspense } from "react";
import { McpView } from "@/components/mcp-view";

export const metadata = {
  title: "MCP IDE Connectors & API Keys",
  description: "Model Context Protocol tools and API key manager for Cursor, Claude, and VS Code.",
};

export default function McpPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<div className="skeleton mx-auto h-40 w-full rounded-xl" />}>
        <McpView />
      </Suspense>
    </div>
  );
}
