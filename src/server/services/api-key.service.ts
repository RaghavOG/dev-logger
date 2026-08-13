import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export interface ApiKeyDto {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export async function listApiKeys(userId: string): Promise<ApiKeyDto[]> {
  const keys = await prisma.apiKey.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  return keys.map((k) => ({
    id: k.id,
    name: k.name,
    keyPrefix: k.keyPrefix,
    lastUsedAt: k.lastUsedAt ? k.lastUsedAt.toISOString() : null,
    createdAt: k.createdAt.toISOString(),
  }));
}

export async function createApiKey(
  userId: string,
  name: string = "Default Key"
): Promise<{ id: string; name: string; key: string; keyPrefix: string }> {
  const randomBytes = crypto.randomBytes(24).toString("hex");
  const rawKey = `dl_live_${randomBytes}`;
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");
  const keyPrefix = `${rawKey.slice(0, 12)}...${rawKey.slice(-4)}`;

  const created = await prisma.apiKey.create({
    data: {
      userId,
      name: name.trim() || "Default Key",
      keyHash,
      keyPrefix,
    },
  });

  return {
    id: created.id,
    name: created.name,
    key: rawKey,
    keyPrefix,
  };
}

export async function revokeApiKey(userId: string, keyId: string): Promise<boolean> {
  const existing = await prisma.apiKey.findFirst({
    where: { id: keyId, userId },
  });
  if (!existing) return false;

  await prisma.apiKey.delete({ where: { id: keyId } });
  return true;
}

export async function validateApiKey(rawKey: string): Promise<string | null> {
  if (!rawKey.startsWith("dl_live_")) return null;
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

  const key = await prisma.apiKey.findUnique({
    where: { keyHash },
    select: { id: true, userId: true },
  });

  if (!key) return null;

  // Update last used asynchronously
  prisma.apiKey
    .update({
      where: { id: key.id },
      data: { lastUsedAt: new Date() },
    })
    .catch(() => {});

  return key.userId;
}
