import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getLlmAuditLogs } from "@/server/services/admin.service";

export const GET = withErrorHandling(async (request: NextRequest) => {
  await requireAdmin();
  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("userId") || undefined;
  const model = searchParams.get("model") || undefined;
  const endpoint = searchParams.get("endpoint") || undefined;
  const status = searchParams.get("status") || undefined;
  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 50;

  const result = await getLlmAuditLogs({
    userId,
    model,
    endpoint,
    status,
    page,
    limit,
  });

  return NextResponse.json(result);
});
