import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { searchKnowledge, searchSchema } from "@/server/services/search.service";

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const { searchParams } = request.nextUrl;
  const input = searchSchema.parse({
    q: searchParams.get("q"),
    repoId: searchParams.get("repoId") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
  });
  return NextResponse.json(await searchKnowledge(userId, input));
});
