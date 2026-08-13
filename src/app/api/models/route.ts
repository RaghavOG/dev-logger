import { NextResponse } from "next/server";
import { listAvailableModels } from "@/server/services/config.service";

/** Public — lists configured chat/embedding models (no secrets). */
export async function GET() {
  return NextResponse.json(listAvailableModels());
}
