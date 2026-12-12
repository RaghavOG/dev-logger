import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { UnauthorizedError, ForbiddenError, NotFoundError } from "@/server/auth-helpers";
import { QuotaExceededError } from "@/server/services/quota.service";

function getPrismaErrorCode(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

/**
 * Wrap a route handler with uniform error handling:
 * 401 for missing auth, 403 for forbidden role, 404 for not found, 409 for conflict,
 * 429 for quota, 400 for validation / malformed JSON errors, 500 otherwise.
 */
export function withErrorHandling<Args extends unknown[]>(
  handler: (...args: Args) => Promise<NextResponse>
) {
  return async (...args: Args): Promise<NextResponse> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return NextResponse.json({ error: error.message || "Unauthorized" }, { status: 401 });
      }
      if (error instanceof ForbiddenError) {
        return NextResponse.json({ error: error.message || "Forbidden" }, { status: 403 });
      }
      if (error instanceof NotFoundError) {
        return NextResponse.json({ error: error.message || "Not found" }, { status: 404 });
      }
      if (error instanceof QuotaExceededError) {
        return NextResponse.json(
          {
            error: error.message,
            quotaExceeded: true,
            currentSpend: error.currentSpend,
            budget: error.budget,
          },
          { status: 429 }
        );
      }
      if (error instanceof ZodError) {
        return NextResponse.json(
          { error: "Invalid input", issues: error.issues },
          { status: 400 }
        );
      }
      if (error instanceof SyntaxError) {
        return NextResponse.json(
          { error: "Invalid JSON payload" },
          { status: 400 }
        );
      }
      const prismaCode = getPrismaErrorCode(error);
      if (prismaCode === "P2025") {
        return NextResponse.json({ error: "Resource not found" }, { status: 404 });
      }
      if (prismaCode === "P2002") {
        return NextResponse.json({ error: "Resource already exists" }, { status: 409 });
      }
      console.error("[api] unhandled error:", error);
      const message = error instanceof Error ? error.message : "Internal error";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  };
}
