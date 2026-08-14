import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getAdminUsersList } from "@/server/services/admin.service";

export const GET = withErrorHandling(async (request: NextRequest) => {
  await requireAdmin();
  const { searchParams } = request.nextUrl;
  const search = searchParams.get("search") || undefined;
  const role = searchParams.get("role") || undefined;
  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 50;

  const result = await getAdminUsersList({ search, role, page, limit });
  return NextResponse.json(result);
});
