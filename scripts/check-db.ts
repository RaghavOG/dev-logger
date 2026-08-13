import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { getNeo4jDriver } from "../src/lib/neo4j";

async function main() {
  console.log("🔍 Checking DevLogger Database Connections...\n");

  // 1. PostgreSQL Check
  try {
    const userCount = await prisma.user.count();
    const logCount = await prisma.logEntry.count();
    const repoCount = await prisma.repo.count();
    const keyCount = await prisma.apiKey.count();
    console.log("✓ PostgreSQL (Prisma): Connected");
    console.log(`  - Users: ${userCount}`);
    console.log(`  - Log Entries: ${logCount}`);
    console.log(`  - Repositories: ${repoCount}`);
    console.log(`  - API Keys: ${keyCount}\n`);
  } catch (e) {
    console.error("✗ PostgreSQL Error:", e instanceof Error ? e.message : e);
  } finally {
    await prisma.$disconnect().catch(() => {});
  }

  // 2. Neo4j Bolt Check
  try {
    const driver = getNeo4jDriver();
    if (!driver) {
      console.log("⚠ Neo4j: Driver not configured or credentials missing in .env\n");
    } else {
      const session = driver.session();
      const res = await session.run("MATCH (n) RETURN count(n) AS nodeCount");
      const nodeCount = res.records[0]?.get("nodeCount")?.toNumber?.() ?? 0;
      await session.close();
      console.log("✓ Neo4j Bolt Graph: Connected");
      console.log(`  - Total Graph Nodes: ${nodeCount}\n`);
    }
  } catch (e) {
    console.error("✗ Neo4j Error:", e instanceof Error ? e.message : e);
  }

  console.log("Diagnostic complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Diagnostic failed:", err);
  process.exit(1);
});
