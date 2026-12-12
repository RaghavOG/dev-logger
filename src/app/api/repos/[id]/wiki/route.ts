import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  generateRepoDocument,
  listRepoDocuments,
} from "@/server/services/wiki.service";

const generateSchema = z.object({
  kind: z.enum(["WIKI", "FLOW"]).default("WIKI"),
  topic: z.string().trim().max(300).optional(),
});

type Context = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(async (_request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  return NextResponse.json(await listRepoDocuments(userId, id));
});

export const POST = withErrorHandling(async (request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const input = generateSchema.parse(await request.json());
  const doc = await generateRepoDocument({
    userId,
    repoId: id,
    kind: input.kind,
    topic: input.topic,
  });
  return NextResponse.json(doc, { status: 201 });
});
