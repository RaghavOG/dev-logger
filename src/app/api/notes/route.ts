import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { createNote, createNoteSchema, listNotes } from "@/server/services/note.service";

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const repoId = request.nextUrl.searchParams.get("repoId") ?? undefined;
  return NextResponse.json(await listNotes(userId, repoId));
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const input = createNoteSchema.parse(await request.json());
  return NextResponse.json(await createNote(userId, input), { status: 201 });
});
