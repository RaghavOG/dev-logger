import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getUserDetailedUsage } from "@/server/services/admin.service";

export const GET = withErrorHandling(
  async (_request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    await requireAdmin();
    const { id: targetUserId } = await params;
    const details = await getUserDetailedUsage(targetUserId);
    return NextResponse.json(details);
  }
);
