import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  createWorkItem,
  createWorkItemSchema,
  listWorkItems,
} from "@/server/services/work-item.service";

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const params = request.nextUrl.searchParams;
  const repoId = params.get("repoId") ?? undefined;
  const source = params.get("source") as
    | "MANUAL"
    | "GITHUB"
    | "AZURE_DEVOPS"
    | undefined;
  return NextResponse.json(await listWorkItems(userId, { repoId, source }));
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const input = createWorkItemSchema.parse(await request.json());
  return NextResponse.json(await createWorkItem(userId, input), { status: 201 });
});
