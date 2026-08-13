import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  exportLogsJson,
  exportLogsMarkdown,
} from "@/server/services/export.service";

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const { searchParams } = request.nextUrl;
  const repoId = searchParams.get("repoId") ?? undefined;
  const format = searchParams.get("format") ?? "markdown";

  if (format === "standup") {
    const { buildStandupExport } = await import(
      "@/server/services/recap.service"
    );
    const data = await buildStandupExport(userId);
    return new NextResponse(data.markdown, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="standup-${new Date().toISOString().slice(0, 10)}.md"`,
      },
    });
  }

  if (format === "json") {
    const data = await exportLogsJson(userId, repoId);
    return NextResponse.json(data);
  }

  const markdown = await exportLogsMarkdown(userId, repoId);
  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="devlogger-export-${new Date().toISOString().slice(0, 10)}.md"`,
    },
  });
});
