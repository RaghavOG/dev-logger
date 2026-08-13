import { NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { buildStandupExport } from "@/server/services/recap.service";

export const GET = withErrorHandling(async () => {
  const userId = await requireUserId();
  return NextResponse.json(await buildStandupExport(userId));
});
