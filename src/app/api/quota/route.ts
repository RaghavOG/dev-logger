import { NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getUserUsageSummary } from "@/server/services/quota.service";

export const GET = withErrorHandling(async () => {
  const userId = await requireUserId();
  const summary = await getUserUsageSummary(userId);
  return NextResponse.json(summary);
});
