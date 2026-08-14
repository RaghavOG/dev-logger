import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

const createClient = () => {
  const adapter = new PrismaPg({ connectionString: env.DATABASE_URL ?? "" });
  return new PrismaClient({ adapter });
};

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Reuse a single client across hot reloads in dev / lambda invocations on Vercel.
// If the cached instance lacks newly added models (e.g. llmCallLog, systemSetting), re-instantiate.
function getClient(): PrismaClient {
  if (
    globalForPrisma.prisma &&
    "apiKey" in globalForPrisma.prisma &&
    "llmCallLog" in globalForPrisma.prisma &&
    "systemSetting" in globalForPrisma.prisma
  ) {
    return globalForPrisma.prisma;
  }
  const client = createClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
  }
  return client;
}

export const prisma = getClient();
