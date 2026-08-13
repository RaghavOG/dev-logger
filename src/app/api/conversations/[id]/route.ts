import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  deleteConversation,
  getConversation,
  mapMessageSources,
  updateConversation,
  updateConversationSchema,
} from "@/server/services/conversation.service";

type Context = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(async (_request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const conversation = await getConversation(userId, id);
  if (!conversation) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: conversation.id,
    title: conversation.title,
    repoId: conversation.repoId,
    chatModelId: conversation.chatModelId,
    repo: conversation.repo,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    messages: conversation.messages.map((m) => ({
      id: m.id,
      role: m.role === "USER" ? "user" : "assistant",
      content: m.content,
      sources: mapMessageSources(m.sources),
      model: m.model,
      createdAt: m.createdAt,
    })),
  });
});

export const PATCH = withErrorHandling(async (request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const input = updateConversationSchema.parse(await request.json());
  const updated = await updateConversation(userId, id, input);
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
});

export const DELETE = withErrorHandling(async (_request: NextRequest, context: Context) => {
  const userId = await requireUserId();
  const { id } = await context.params;
  const deleted = await deleteConversation(userId, id);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
