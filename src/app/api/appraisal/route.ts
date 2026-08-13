import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { generateAppraisalPacket } from "@/server/services/appraisal.service";

export const GET = withErrorHandling(async (request: NextRequest) => {
  const userId = await requireUserId();
  const { searchParams } = request.nextUrl;
  const quarter = (searchParams.get("quarter") as "Q1" | "Q2" | "Q3" | "Q4" | "FULL") || "Q1";
  const year = Number(searchParams.get("year")) || new Date().getFullYear();
  const format = searchParams.get("format"); // "markdown" | "json"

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
