import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getIntegrationStatus } from "@/server/services/config.service";

/** Lightweight health + integration status (no auth required). */
export async function GET() {
  const integrations = getIntegrationStatus();
  let dbReachable = false;

  if (integrations.postgres) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbReachable = true;
    } catch {
      dbReachable = false;
    }
  }

  const ok = integrations.postgres && dbReachable;

  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      integrations: {
        ...integrations,
        postgresReachable: dbReachable,
      },
    },
    { status: ok ? 200 : 503 }
  );
}
