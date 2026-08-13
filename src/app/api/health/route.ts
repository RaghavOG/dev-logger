import { NextResponse } from "next/server";
import { getIntegrationStatus } from "@/server/services/config.service";

/** Lightweight health + integration status (no auth required). */
export async function GET() {
  const integrations = getIntegrationStatus();
  const ok = integrations.postgres;

  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      integrations,
    },
    { status: ok ? 200 : 503 }
  );
}
