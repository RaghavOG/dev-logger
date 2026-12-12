import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  refineRequestSchema,
  runRefineWorkflow,
} from "@/server/services/refine.service";

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const input = refineRequestSchema.parse(await request.json());
  return NextResponse.json(await runRefineWorkflow(userId, input));
});
