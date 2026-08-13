import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { UnauthorizedError } from "@/server/auth-helpers";

/**
 * Wrap a route handler with uniform error handling:
 * 401 for missing auth, 400 for validation errors, 500 otherwise.
 */
export function withErrorHandling<Args extends unknown[]>(
  handler: (...args: Args) => Promise<NextResponse>
) {
  return async (...args: Args): Promise<NextResponse> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (error instanceof ZodError) {
        return NextResponse.json(
          { error: "Invalid input", issues: error.issues },
          { status: 400 }
        );
      }
      console.error("[api] unhandled error:", error);
      const message = error instanceof Error ? error.message : "Internal error";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  };
}
