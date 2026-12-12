import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getAdminUsersList } from "@/server/services/admin.service";

const querySchema = z.object({
  search: z.string().min(1).optional(),
  role: z.enum(["USER", "ADMIN", "SUPER_ADMIN"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const GET = withErrorHandling(async (request: NextRequest) => {
  await requireAdmin();
  const { searchParams } = request.nextUrl;
  const parsed = querySchema.parse({
    search: searchParams.get("search") || undefined,
    role: searchParams.get("role") || undefined,
    page: searchParams.get("page") || undefined,
    limit: searchParams.get("limit") || undefined,
  });

  const result = await getAdminUsersList(parsed);
  return NextResponse.json(result);
});
