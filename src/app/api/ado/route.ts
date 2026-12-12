import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getAdoStatus, listAdoWorkItems } from "@/server/services/ado.service";

const adoQuerySchema = z.object({
  projectName: z.string().min(1).optional(),
  iterationPath: z.string().min(1).optional(),
  status: z.enum(["OPEN", "IN_PROGRESS", "DONE"]).optional(),
  activeOnly: z.boolean().default(false),
});

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const params = request.nextUrl.searchParams;

  if (params.get("view") === "status") {
    return NextResponse.json(await getAdoStatus(userId));
  }

  const parsed = adoQuerySchema.parse({
    projectName: params.get("project") || undefined,
    iterationPath: params.get("iteration") || undefined,
    status: params.get("status") || undefined,
    activeOnly: params.get("active") === "true",
  });

  return NextResponse.json(await listAdoWorkItems(userId, parsed));
});
