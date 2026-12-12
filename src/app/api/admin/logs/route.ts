import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getLlmAuditLogs } from "@/server/services/admin.service";

const querySchema = z.object({
  userId: z.string().min(1).optional(),
  model: z.string().min(1).optional(),
  endpoint: z.string().min(1).optional(),
  status: z.enum(["SUCCESS", "ERROR", "QUOTA_EXCEEDED"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const GET = withErrorHandling(async (request: NextRequest) => {
  await requireAdmin();
  const { searchParams } = request.nextUrl;
  const parsed = querySchema.parse({
    userId: searchParams.get("userId") || undefined,
    model: searchParams.get("model") || undefined,
    endpoint: searchParams.get("endpoint") || undefined,
    status: searchParams.get("status") || undefined,
    page: searchParams.get("page") || undefined,
    limit: searchParams.get("limit") || undefined,
  });

  const result = await getLlmAuditLogs(parsed);
  return NextResponse.json(result);
});
