import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  createConversation,
  createConversationSchema,
  listConversations,
} from "@/server/services/conversation.service";

export const GET = withErrorHandling(async () => {
  const userId = await requireUserId();
  return NextResponse.json(await listConversations(userId));
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const input = createConversationSchema.parse(await request.json().catch(() => ({})));
  const conversation = await createConversation(userId, input);
  return NextResponse.json(conversation, { status: 201 });
});
