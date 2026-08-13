import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { createLog, createLogSchema, listLogs } from "@/server/services/log.service";

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const { searchParams } = request.nextUrl;
  const logs = await listLogs(userId, {
    repoId: searchParams.get("repoId") ?? undefined,
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
  });
  return NextResponse.json(logs);
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const input = createLogSchema.parse(await request.json());
  return NextResponse.json(await createLog(userId, input), { status: 201 });
});
