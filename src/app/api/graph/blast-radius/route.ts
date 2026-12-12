import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  indexRepoCodeGraph,
  queryBlastRadius,
} from "@/server/services/code-graph.service";

const querySchema = z.object({
  target: z.string().trim().min(1).max(200),
  repoId: z.string().min(1).optional(),
});

const indexSchema = z.object({
  repoId: z.string().min(1),
  commitSha: z.string().optional(),
  files: z
    .array(
      z.object({
        path: z.string().min(1),
        content: z.string().max(200_000),
      })
    )
    .max(200),
});

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const { searchParams } = request.nextUrl;
  const parsed = querySchema.parse({
    target: searchParams.get("target") || "",
    repoId: searchParams.get("repoId") || undefined,
  });
  return NextResponse.json(await queryBlastRadius({ userId, ...parsed }));
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const input = indexSchema.parse(await request.json());
  return NextResponse.json(await indexRepoCodeGraph({ userId, ...input }));
});
