import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { listApiKeys, createApiKey } from "@/server/services/api-key.service";
import { z } from "zod";

const createKeySchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
});

export const GET = withErrorHandling(async () => {
  const userId = await requireUserId();
  const keys = await listApiKeys(userId);
  return NextResponse.json(keys);
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const body = await request.json().catch(() => ({}));
  const input = createKeySchema.parse(body);
  const newKey = await createApiKey(userId, input.name);
  return NextResponse.json(newKey, { status: 201 });
});
