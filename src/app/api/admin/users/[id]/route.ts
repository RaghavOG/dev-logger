import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { updateUserQuotaAndRole } from "@/server/services/admin.service";
import { z } from "zod";

const updateUserSchema = z.object({
  role: z.enum(["USER", "ADMIN", "SUPER_ADMIN"]).optional(),
  monthlyBudgetUsd: z.number().min(0).max(10000).optional(),
  tokenQuotaMonthly: z.number().min(0).max(100_000_000).optional(),
  isQuotaBlocked: z.boolean().optional(),
  resetUsage: z.boolean().optional(),
});

export const PUT = withErrorHandling(
  async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const actor = await requireAdmin();
    const { id: targetUserId } = await params;
    const body = await request.json();
    const input = updateUserSchema.parse(body);

    const updated = await updateUserQuotaAndRole(
      actor.role as "ADMIN" | "SUPER_ADMIN",
      targetUserId,
      input
    );

    return NextResponse.json(updated);
  }
);
