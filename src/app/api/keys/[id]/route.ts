import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { revokeApiKey } from "@/server/services/api-key.service";

export const DELETE = withErrorHandling(
  async (
    _request: NextRequest,
    context: { params: Promise<{ id: string }> }
  ) => {
    const userId = await requireUserId();
    const { id } = await context.params;
    const success = await revokeApiKey(userId, id);
    if (!success) {
      return NextResponse.json({ error: "Key not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  }
);
