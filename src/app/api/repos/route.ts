import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { createRepo, createRepoSchema, listRepos } from "@/server/services/repo.service";

export const GET = withErrorHandling(async () => {
  const userId = await requireUserId();
  return NextResponse.json(await listRepos(userId));
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const input = createRepoSchema.parse(await request.json());
  return NextResponse.json(await createRepo(userId, input), { status: 201 });
});
