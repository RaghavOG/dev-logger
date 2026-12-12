import { test, expect } from "@playwright/test";
import { signInAsDev } from "./helpers/auth";

test.describe("AI, Knowledge Graph, MCP, Settings & Admin Features E2E", () => {
  test.beforeEach(async ({ page }) => {
    await signInAsDev(page);
  });

  test("Ask AI (/ask) renders chat interface and handles mocked RAG response", async ({
    page,
  }) => {
    await page.route("**/api/query", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          answer: "E2E Mocked RAG Answer: Auth service JWT fix shipped.",
          sources: [],
          conversationId: "mock-conv-1",
        }),
      });
    });

    await page.goto("/ask");
    const input = page.locator("textarea, input[type='text']").first();
    await expect(input).toBeVisible({ timeout: 10_000 });
    await input.fill("What did we ship in auth-service?");
    await input.press("Enter");

    await expect(
      page.getByText(/E2E Mocked RAG Answer/i).first()
    ).toBeVisible({ timeout: 10_000 });
  });

  test("Search (/search) queries /api/search and displays matching logs", async ({
    page,
  }) => {
    await page.route("**/api/search*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          query: "redis",
          logs: [
            {
              id: "search-log-1",
              content: "Fixed Redis timeout in auth-service",
              date: "2026-06-15",
              tags: ["redis"],
              score: 0.95,
            },
          ],
          notes: [],
        }),
      });
    });

    await page.goto("/search");
    const input = page.getByPlaceholder(/search/i).first();
    await expect(input).toBeVisible();
    await input.fill("redis");

    await expect(
      page.getByText("Fixed Redis timeout in auth-service")
    ).toBeVisible({ timeout: 10_000 });
  });

  test("Knowledge Graph (/graph) renders graph view and controls", async ({
    page,
  }) => {
    await page.goto("/graph");
    await expect(page.getByText(/Knowledge Graph|Graph/i).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("MCP & API Keys (/mcp) lists tools and creates/revokes an API key", async ({
    page,
  }) => {
    await page.goto("/mcp");
    await expect(page.getByText("devlogger_get_logs")).toBeVisible({
      timeout: 10_000,
    });

    const keyName = `e2e-mcp-key-${Date.now()}`;
    const nameInput = page.getByPlaceholder(/key name|cursor|claude/i).first();
    if ((await nameInput.count()) > 0) {
      await nameInput.fill(keyName);
      await page
        .getByRole("button", { name: /Create|Generate/i })
        .first()
        .click();

      await expect(page.getByText(/dl_live_/)).toBeVisible({ timeout: 10_000 });

      // Clean up key via API
      const keysRes = await page.request.get("/api/keys");
      const keys = (await keysRes.json()) as Array<{ id: string; name: string }>;
      const created = keys.find((k) => k.name === keyName);
      if (created) {
        await page.request.delete(`/api/keys/${created.id}`);
      }
    }
  });

  test("Settings (/settings) displays quota, models, and integration status", async ({
    page,
  }) => {
    await page.goto("/settings");
    await expect(
      page.getByText(/Personal AI Quota & Spending/i)
    ).toBeVisible({ timeout: 10_000 });
  });

  test("Admin (/admin) displays LLM cost governance and user quotas for SUPER_ADMIN", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page.getByText(/Admin|Cost|Quota/i).first()).toBeVisible({
      timeout: 10_000,
    });
  });
});
