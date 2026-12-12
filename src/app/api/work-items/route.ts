import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  createWorkItem,
  createWorkItemSchema,
  listWorkItems,
} from "@/server/services/work-item.service";

const querySchema = z.object({
  repoId: z.string().min(1).optional(),
  source: z.enum(["MANUAL", "GITHUB", "AZURE_DEVOPS"]).optional(),
});

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const params = request.nextUrl.searchParams;
  const parsed = querySchema.parse({
    repoId: params.get("repoId") || undefined,
    source: params.get("source") || undefined,
  });
  return NextResponse.json(await listWorkItems(userId, parsed));
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const input = createWorkItemSchema.parse(await request.json());
  return NextResponse.json(await createWorkItem(userId, input), { status: 201 });
});
