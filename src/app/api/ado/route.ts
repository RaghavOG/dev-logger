import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getAdoStatus, listAdoWorkItems } from "@/server/services/ado.service";

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const params = request.nextUrl.searchParams;

  if (params.get("view") === "status") {
    return NextResponse.json(await getAdoStatus(userId));
  }

  const projectName = params.get("project") ?? undefined;
  const iteration = params.get("iteration") ?? undefined;
  const status = params.get("status") as
    | "OPEN"
    | "IN_PROGRESS"
    | "DONE"
    | undefined;
  const activeOnly = params.get("active") === "true";

  return NextResponse.json(
    await listAdoWorkItems(userId, {
      projectName,
      iterationPath: iteration,
      status,
      activeOnly,
    })
  );
});
