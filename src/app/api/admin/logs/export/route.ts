import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { exportLlmAuditLogsCsv } from "@/server/services/admin.service";

export const GET = withErrorHandling(async () => {
  await requireAdmin();
  const csv = await exportLlmAuditLogsCsv();
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="devlogger-llm-audit-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
});
