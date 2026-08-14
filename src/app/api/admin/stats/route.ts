import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getAdminOverviewStats } from "@/server/services/admin.service";

export const GET = withErrorHandling(async () => {
  await requireAdmin();
  const stats = await getAdminOverviewStats();
  return NextResponse.json(stats);
});
