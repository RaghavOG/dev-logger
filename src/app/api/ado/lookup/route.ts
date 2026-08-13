import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { lookupAdoWorkItem } from "@/server/services/ado.service";

const lookupSchema = z.object({
  id: z.string().trim().min(1),
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const { id } = lookupSchema.parse(await request.json());
  return NextResponse.json(await lookupAdoWorkItem(userId, id));
});
