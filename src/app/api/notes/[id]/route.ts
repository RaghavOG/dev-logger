import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  deleteNote,
  updateNote,
  updateNoteSchema,
} from "@/server/services/note.service";

type Context = { params: Promise<{ id: string }> };

export const PATCH = withErrorHandling(async (request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const input = updateNoteSchema.parse(await request.json());
  const note = await updateNote(userId, id, input);
  if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(note);
});

export const DELETE = withErrorHandling(async (_request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const deleted = await deleteNote(userId, id);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
