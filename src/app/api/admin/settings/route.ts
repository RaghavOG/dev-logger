import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, requireSuperAdmin } from "@/server/auth-helpers";
import { withErrorHandling } from "@/server/api-utils";
import { getSystemSettings, updateSystemSetting } from "@/server/services/admin.service";
import { z } from "zod";

const updateSettingSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
});

export const GET = withErrorHandling(async () => {
  await requireAdmin();
  const settings = await getSystemSettings();
  return NextResponse.json(settings);
});

export const PUT = withErrorHandling(async (request: NextRequest) => {
  // Changing global policies and emergency killswitches requires Super Admin
  await requireSuperAdmin();
  const body = await request.json();
  const { key, value } = updateSettingSchema.parse(body);

  const updated = await updateSystemSetting(key, value);
  return NextResponse.json(updated);
});
