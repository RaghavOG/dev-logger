import { NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { fetchGraph } from "@/server/services/graph.service";

export const GET = withErrorHandling(async () => {
  const userId = await requireUserId();
  const graph = await fetchGraph(userId);
  if (graph === null) {
    return NextResponse.json(
      { error: "Neo4j is not configured or unreachable" },
      { status: 503 }
    );
  }
  return NextResponse.json(graph);
});
