import { NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getEngagementStats } from "@/server/services/engagement.service";

/** Lightweight engagement data for streaks, nav badges, and today header. */
export const GET = withErrorHandling(async () => {
  const userId = await requireUserId();
  return NextResponse.json(await getEngagementStats(userId));
});
