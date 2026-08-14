import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { calculateLlmCost } from "../src/lib/llm-pricing";
import { subDays } from "date-fns";

async function main() {
  console.log("Seeding realistic LLM usage records for Admin testing...");

  const user = await prisma.user.upsert({
    where: { email: "dev@localhost" },
    update: { role: "SUPER_ADMIN", monthlyBudgetUsd: 25.0, tokenQuotaMonthly: 1_000_000 },
    create: {
      email: "dev@localhost",
      name: "Local Developer",
      role: "SUPER_ADMIN",
      monthlyBudgetUsd: 25.0,
      tokenQuotaMonthly: 1_000_000,
    },
  });

  const models = [
    "gpt-4o-mini",
    "gpt-4o",
    "claude-3-5-sonnet",
    "text-embedding-3-small",
    "deepseek-r1",
  ];

  const endpoints = ["RAG_QUERY", "EMBEDDING", "STANDUP", "APPRAISAL"];

  const sampleCalls = [];

  // Generate 45 realistic LLM calls across the last 20 days
  for (let i = 0; i < 45; i++) {
    const daysAgo = Math.floor(Math.random() * 20);
    const createdAt = subDays(new Date(), daysAgo);
    const model = models[Math.floor(Math.random() * models.length)];
    const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];

    const promptTokens = Math.floor(Math.random() * 1500) + 200;
    const completionTokens = endpoint === "EMBEDDING" ? 0 : Math.floor(Math.random() * 600) + 50;
    const totalTokens = promptTokens + completionTokens;
    const latencyMs = Math.floor(Math.random() * 600) + 120;
    const costUsd = calculateLlmCost(model, promptTokens, completionTokens);

    sampleCalls.push({
      userId: user.id,
      model,
      endpoint,
      promptTokens,
      completionTokens,
      totalTokens,
      costUsd,
      latencyMs,
      status: "SUCCESS" as const,
      createdAt,
    });
  }

  await prisma.llmCallLog.createMany({
    data: sampleCalls,
  });

  console.log(`✓ Seeded ${sampleCalls.length} LLM call logs.`);
  console.log(`✓ User ${user.email} role updated to SUPER_ADMIN.`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to seed LLM usage:", err);
  process.exit(1);
});
