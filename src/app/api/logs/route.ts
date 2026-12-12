import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { createLog, createLogSchema, listLogs } from "@/server/services/log.service";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const querySchema = z.object({
  repoId: z.string().min(1).optional(),
  from: z.string().regex(isoDateRegex, "Expected YYYY-MM-DD date").optional(),
  to: z.string().regex(isoDateRegex, "Expected YYYY-MM-DD date").optional(),
});

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const { searchParams } = request.nextUrl;
  const parsed = querySchema.parse({
    repoId: searchParams.get("repoId") || undefined,
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
  });
  const logs = await listLogs(userId, parsed);
  return NextResponse.json(logs);
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const input = createLogSchema.parse(await request.json());
  return NextResponse.json(await createLog(userId, input), { status: 201 });
});
