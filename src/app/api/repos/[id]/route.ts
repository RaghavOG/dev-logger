import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { deleteRepo, getRepo } from "@/server/services/repo.service";

type Context = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(async (_request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const repo = await getRepo(userId, id);
  if (!repo) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(repo);
});

export const DELETE = withErrorHandling(async (_request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const deleted = await deleteRepo(userId, id);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
