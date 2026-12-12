import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { generateAppraisalPacket } from "@/server/services/appraisal.service";

const querySchema = z.object({
  quarter: z.enum(["Q1", "Q2", "Q3", "Q4", "FULL"]).default("Q1"),
  year: z.coerce.number().int().min(2000).max(2100).default(new Date().getUTCFullYear()),
  format: z.enum(["json", "markdown"]).optional(),
});

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const { searchParams } = request.nextUrl;
  const { quarter, year, format } = querySchema.parse({
    quarter: searchParams.get("quarter") || undefined,
    year: searchParams.get("year") || undefined,
    format: searchParams.get("format") || undefined,
  });

  const packet = await generateAppraisalPacket(userId, { year, quarter });

  if (format === "markdown") {
    return new NextResponse(packet.markdown, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="appraisal-packet-${year}-${quarter}.md"`,
      },
    });
  }

  return NextResponse.json(packet);
});
