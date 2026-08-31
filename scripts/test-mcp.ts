import "dotenv/config";

import { prisma } from "../src/lib/prisma";
import { createApiKey, validateApiKey, listApiKeys, revokeApiKey } from "../src/server/services/api-key.service";
import { getDashboardStats } from "../src/server/services/stats.service";
import { buildStandupExport } from "../src/server/services/recap.service";
import { createNote, listNotes } from "../src/server/services/note.service";

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition: boolean, testName: string, extraInfo?: string) {
  totalTests++;
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    passedTests++;
  } else {
    console.error(`  ❌ FAIL: ${testName} ${extraInfo ? `-> ${extraInfo}` : ""}`);
    failedTests++;
  }
}

async function runEnhancedTestSuite() {
  console.log("\n🚀 Starting DevLogger Enhanced MCP & Core Architecture Test Suite...\n");

  try {
    // ──────────────── 1. User & Auth Setup ────────────────
    console.log("▶ [Category 1] User Resolution & Multi-Tenant Boundaries");
    let testUser = await prisma.user.findFirst({ orderBy: { email: "asc" } });
    if (!testUser) {
      testUser = await prisma.user.create({
        data: {
          email: "developer@local.dev",
          name: "Lead Developer",
          role: "USER",
        },
      });
    }
    assert(Boolean(testUser?.id), "Active database connection & primary test user resolved");

    // ──────────────── 2. Repository Management ────────────────
    console.log("\n▶ [Category 2] Tracked Repositories & Codebase Entities");
    const testRepoName = `auth-service-test-${Date.now().toString().slice(-4)}`;
    const repo = await prisma.repo.create({
      data: {
        userId: testUser.id,
        name: testRepoName,
        description: "Authentication and JWT Session Token Service",
        url: "https://github.com/company/auth-service",
        source: "MANUAL",
      },
    });
    assert(Boolean(repo.id), `Repository created: "${repo.name}"`);
    assert(repo.name === testRepoName, "Repository name correctly stored");

    const repoList = await prisma.repo.findMany({
      where: { userId: testUser.id },
      include: { _count: { select: { logs: true, workItems: true, notes: true } } },
    });
    assert(repoList.length > 0, "Repositories listed with aggregated relation counts");

    // ──────────────── 3. Work Item & User Story Context (Rich ADO Fields) ────────────────
    console.log("\n▶ [Category 3] Work Item / User Story Lifecycle & Rich ADO Context");
    const testTicketRef = `US-${Date.now().toString().slice(-4)}`;
    const workItem = await prisma.workItem.create({
      data: {
        userId: testUser.id,
        repoId: repo.id,
        externalRef: testTicketRef,
        title: "Implement Redis Token Revocation Blacklist",
        description: "As a security engineer, revoke compromised JWTs in Redis cluster within 100ms.",
        acceptanceCriteria: "1. Key expiration must match token lifetime. 2. Must respond in <5ms.",
        reproSteps: "1. Generate token. 2. Revoke. 3. Verify rejected on subsequent request.",
        severity: "1 - Critical",
        assignedTo: "Lead Developer",
        devOwner: "Raghav",
        qaOwner: "QA Lead",
        boardColumn: "In Development",
        commentsJson: [
          { id: 1, author: "Lead Developer", text: "Benchmarked Redis cluster latency at 1.2ms.", date: new Date().toISOString() },
        ],
        type: "STORY",
        status: "OPEN",
        priority: 1,
        projectName: "Security Core",
        source: "AZURE_DEVOPS",
      },
    });
    assert(Boolean(workItem.id), `User Story created: #${workItem.externalRef} - ${workItem.title}`);
    assert(workItem.severity === "1 - Critical", "Story severity (Critical) accurately stored");
    assert(Boolean(workItem.acceptanceCriteria), "Acceptance criteria context parsed and stored");
    assert(Boolean(workItem.reproSteps), "Repro steps context parsed and stored");

    // Query Work Item Context (as MCP devlogger_query_ticket does)
    const queriedStory = await prisma.workItem.findFirst({
      where: {
        userId: testUser.id,
        OR: [
          { externalRef: testTicketRef },
          { title: { contains: "Redis Token Revocation", mode: "insensitive" } },
        ],
      },
      include: {
        repo: true,
        logs: true,
      },
    });
    assert(Boolean(queriedStory), `Story search by ID & Title keyword matched: #${testTicketRef}`);
    assert(queriedStory?.repo?.name === testRepoName, "Story correctly linked to parent repo context");
    assert(queriedStory?.devOwner === "Raghav", "Dev Owner metadata surfaced in story context");

    // ──────────────── 4. Daily Work Log Entry with Ticket & Repo ────────────────
    console.log("\n▶ [Category 4] Work Log Journaling & Relation Assembly");
    const logContent = `Resolved cache race condition during Redis token blacklist sync #${testTicketRef} @${testRepoName}`;
    const logEntry = await prisma.logEntry.create({
      data: {
        userId: testUser.id,
        repoId: repo.id,
        workItemId: workItem.id,
        content: logContent,
        date: new Date(),
        tags: ["redis", "security", "bugfix"],
      },
    });
    assert(Boolean(logEntry.id), "Work log created and linked to Story + Repo");

    // Verify Story Context retrieves linked log
    const storyWithLogs = await prisma.workItem.findUnique({
      where: { id: workItem.id },
      include: { logs: true },
    });
    assert(storyWithLogs?.logs.length === 1, "User Story context accurately surfaces linked logs");
    assert(storyWithLogs?.logs[0]?.content === logContent, "Log content matches linked user story");

    // ──────────────── 5. Engineering Architecture Notes ────────────────
    console.log("\n▶ [Category 5] Architectural Notes & Knowledge Capture");
    const note = await createNote(testUser.id, {
      title: "Redis Cluster Connection Failover Strategy",
      content: "Ensure sentinel failover timeout is tuned to 1500ms to avoid cascaded 504s under load.",
      repoId: repo.id,
      tags: ["redis", "architecture", "failover"],
    });
    assert(Boolean(note.id), `Arch note created: "${note.title}"`);

    const notesList = await listNotes(testUser.id, repo.id);
    assert(notesList.some((n) => n.id === note.id), "Arch note listed under repository context filter");

    // ──────────────── 6. Historical Recall & Search Filtering ────────────────
    console.log("\n▶ [Category 6] Semantic & Keyword Query Engine");
    const matchedLogs = await prisma.logEntry.findMany({
      where: {
        userId: testUser.id,
        content: { contains: "Redis token", mode: "insensitive" },
      },
      include: { repo: true, workItem: true },
    });
    assert(matchedLogs.length > 0, "Keyword query returned relevant log entries");
    assert(matchedLogs[0].workItem?.externalRef === testTicketRef, "Search result preserved Work Item metadata");

    // ──────────────── 7. Morning Standup & Recap Aggregation ────────────────
    console.log("\n▶ [Category 7] Automated Morning Standup Compilation");
    const standup = await buildStandupExport(testUser.id);
    assert(Boolean(standup.markdown), "Morning Standup generated in markdown format");
    assert(standup.markdown.includes("Today") || standup.markdown.includes("Open"), "Standup contains structured daily sections");

    // ──────────────── 8. Analytics & Velocity Heatmap ────────────────
    console.log("\n▶ [Category 8] Engineering Velocity & Dashboard Stats");
    const stats = await getDashboardStats(testUser.id);
    assert(stats.totals.logs > 0, "Dashboard metrics reflect newly recorded work logs");
    assert(stats.totals.repos > 0, "Dashboard metrics track active repositories count");
    assert(stats.totals.workItems > 0, "Dashboard metrics track open user stories");

    // ──────────────── 9. API Keys & Machine-to-Machine Security ────────────────
    console.log("\n▶ [Category 9] API Key Lifecycle & Tamper Rejection");
    const keyData = await createApiKey(testUser.id, "Enhanced Integration Key");
    assert(keyData.key.startsWith("dl_live_"), "Key has standard prefix dl_live_");

    const validatedUserId = await validateApiKey(keyData.key);
    assert(validatedUserId === testUser.id, "Active API Key validates user identity");

    const forgedAuth = await validateApiKey(keyData.key + "_tampered");
    assert(forgedAuth === null, "Tampered API Key rejected with null");

    const userKeys = await listApiKeys(testUser.id);
    assert(userKeys.some((k) => k.id === keyData.id), "API Key listed in personal keys dashboard");

    await revokeApiKey(testUser.id, keyData.id);
    const postRevoke = await validateApiKey(keyData.key);
    assert(postRevoke === null, "Revoked key immediately invalidated");

    // ──────────────── 10. Teardown & Clean Up ────────────────
    console.log("\n▶ [Category 10] Test Teardown & Foreign Key Integrity");
    await prisma.logEntry.delete({ where: { id: logEntry.id } });
    await prisma.note.delete({ where: { id: note.id } });
    await prisma.workItem.delete({ where: { id: workItem.id } });
    await prisma.repo.delete({ where: { id: repo.id } });
    assert(true, "Test fixtures cleaned up gracefully without constraint violations");

    console.log("\n=======================================================");
    console.log(`🏁 Enhanced Test Summary: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
    console.log("=======================================================\n");

    if (failedTests > 0) {
      process.exit(1);
    }
  } catch (err: any) {
    console.error("\n💥 Unexpected error during test execution:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runEnhancedTestSuite();
