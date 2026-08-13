import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import {
  sendMessage,
  sendMessageSchema,
} from "@/server/services/conversation.service";

export const maxDuration = 60;

export const POST = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const input = sendMessageSchema.parse(await request.json());
  return NextResponse.json(await sendMessage(userId, input));
});
