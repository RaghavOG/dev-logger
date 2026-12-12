import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  deleteWorkItem,
  updateWorkItem,
  updateWorkItemSchema,
} from "@/server/services/work-item.service";

type Context = { params: Promise<{ id: string }> };

export const PATCH = withErrorHandling(async (request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const input = updateWorkItemSchema.parse(await request.json());
  const item = await updateWorkItem(userId, id, input);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(item);
});

export const DELETE = withErrorHandling(async (_request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const deleted = await deleteWorkItem(userId, id);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
