import { NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { runSync } from "@/server/services/sync";

export const maxDuration = 60;

export const POST = withErrorHandling(async () => {
  const userId = await requireUserId();
  return NextResponse.json(await runSync(userId));
});
