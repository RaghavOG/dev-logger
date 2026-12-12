import { test, expect } from "@playwright/test";
import { signInAsDev } from "./helpers/auth";

test.describe("UI & Functional Bug Regression Tests", () => {
  test.beforeEach(async ({ page }) => {
    await signInAsDev(page);
  });

  test("Postman collection download link on /api-docs must not 404", async ({
    page,
  }) => {
    await page.goto("/api-docs");
    const link = page.getByRole("link", { name: /Postman Collection/i });
    await expect(link).toBeVisible();
    const href = await link.getAttribute("href");
    expect(href).toBeTruthy();

    const res = await page.request.get(href!);
    expect(res.status()).toBe(200);
  });

  test("Dashboard 'Log entries' card and engagement banner link to /today, not /", async ({
    page,
  }) => {
    await page.goto("/dashboard");

    const logEntriesLink = page.locator("a", { hasText: "Log entries" });
    await expect(logEntriesLink).toBeVisible();
    await expect(logEntriesLink).toHaveAttribute("href", "/today");

    const logNowBanner = page.locator("a", { hasText: /Log now/i });
    if ((await logNowBanner.count()) > 0) {
      await expect(logNowBanner.first()).toHaveAttribute("href", "/today");
    }
  });

  test("Repo detail page must not render javascript: URLs in anchor hrefs", async ({
    page,
  }) => {
    await page.route("**/api/repos/xss-repo-id", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "xss-repo-id",
          name: "xss-repo",
          url: "javascript:alert(1)",
          source: "MANUAL",
          workItems: [
            {
              id: "wi-1",
              title: "Evil Work Item",
              type: "TASK",
              status: "OPEN",
              url: "javascript:alert(2)",
              externalRef: null,
              source: "MANUAL",
            },
          ],
          notes: [],
          logs: [],
        }),
      });
    });

    await page.goto("/repos/xss-repo-id");
    await expect(page.getByText("xss-repo")).toBeVisible();

    const jsLinks = page.locator('a[href^="javascript:"]');
    await expect(jsLinks).toHaveCount(0);
  });

  test("Knowledge Graph nodeLabel escapes HTML to prevent XSS", async ({
    page,
  }) => {
    await page.route("**/api/graph*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          nodes: [
            {
              id: "node-xss",
              label: "Repo",
              name: '<img src=x onerror="window.__xssTriggered=true">',
            },
          ],
          links: [],
        }),
      });
    });

    await page.goto("/graph");
    await page.waitForTimeout(500);
    const xssTriggered = await page.evaluate(
      () => (window as unknown as { __xssTriggered?: boolean }).__xssTriggered
    );
    expect(xssTriggered).toBeUndefined();
  });

  test("Standup page handles API 500 without unhandled promise rejections", async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on("pageerror", (err) => pageErrors.push(err));

    await page.route("**/api/standup*", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Simulated server failure" }),
      });
    });

    await page.goto("/standup");
    await page.waitForTimeout(500);
    expect(pageErrors).toHaveLength(0);
  });

  test("SearchPanel ignores stale out-of-order responses", async ({
    page,
  }) => {
    await page.route("**/api/search*", async (route) => {
      const url = new URL(route.request().url());
      const q = url.searchParams.get("q") || "";

      if (q === "first") {
        await new Promise((r) => setTimeout(r, 400));
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            query: "first",
            logs: [
              {
                id: "log-first",
                content: "STALE_FIRST_RESULT",
                date: "2026-06-15",
                tags: [],
                score: 0.9,
              },
            ],
            notes: [],
          }),
        });
      } else {
        await new Promise((r) => setTimeout(r, 40));
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            query: q,
            logs: [
              {
                id: "log-second",
                content: "FRESH_SECOND_RESULT",
                date: "2026-06-15",
                tags: [],
                score: 0.9,
              },
            ],
            notes: [],
          }),
        });
      }
    });

    await page.goto("/search");
    const input = page.getByPlaceholder(/search/i).first();
    await input.fill("first");
    await page.waitForTimeout(260);
    await input.fill("second");
    await page.waitForTimeout(600);

    await expect(page.getByText("FRESH_SECOND_RESULT")).toBeVisible();
    await expect(page.getByText("STALE_FIRST_RESULT")).toHaveCount(0);
  });
});

test.describe("ActivityHeatmap timezone accuracy", () => {
  test.use({ timezoneId: "America/New_York" });

  test("hovering a heatmap date in negative UTC offset shows the exact calendar date", async ({
    page,
  }) => {
    await signInAsDev(page);

    await page.route("**/api/stats*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          totals: { logs: 3, notes: 0, repos: 0, workItems: 0 },
          heatmap: [{ date: "2026-06-15", count: 3 }],
          topTags: [],
          topRepos: [],
        }),
      });
    });

    await page.goto("/stats");
    const cell = page.locator('[data-date="2026-06-15"]');
    if ((await cell.count()) > 0) {
      await cell.first().hover();
      await expect(page.getByText(/Jun 15, 2026/)).toBeVisible();
    }
  });
});
