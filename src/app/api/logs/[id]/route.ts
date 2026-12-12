import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  deleteLog,
  updateLog,
  updateLogSchema,
} from "@/server/services/log.service";

type Context = { params: Promise<{ id: string }> };

export const PATCH = withErrorHandling(async (request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const input = updateLogSchema.parse(await request.json());
  const log = await updateLog(userId, id, input);
  if (!log) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(log);
});

export const DELETE = withErrorHandling(async (_request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const deleted = await deleteLog(userId, id);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
