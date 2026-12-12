import { test, expect } from "@playwright/test";
import { signInAsDev, createTempApiKey, deleteTempApiKey } from "./helpers/auth";

test.describe("API Security, Auth, Validation & Regression Tests", () => {
  test("forged session cookie must not grant access to protected routes or APIs", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    await context.addCookies([
      {
        name: "authjs.session-token",
        value: "forged-invalid-token",
        domain: "127.0.0.1",
        path: "/",
      },
    ]);

    const apiRes = await context.request.get("/api/logs");
    expect(apiRes.status()).toBe(401);

    const page = await context.newPage();
    await page.goto("/today");
    await expect(page).toHaveURL(/\/signin/);

    await context.close();
  });

  test("unauthenticated requests to protected APIs return 401", async ({
    request,
  }) => {
    for (const endpoint of ["/api/logs", "/api/keys", "/api/admin/users"]) {
      const res = await request.get(endpoint);
      expect(res.status(), `Expected 401 for ${endpoint}`).toBe(401);
    }
  });

  test.describe("Authenticated API checks", () => {
    let apiKey: string;
    let apiKeyId: string;

    test.beforeEach(async ({ page }) => {
      await signInAsDev(page);
      const created = await createTempApiKey(page.request);
      apiKey = created.key;
      apiKeyId = created.id;
    });

    test.afterEach(async ({ page }) => {
      if (apiKeyId) {
        await deleteTempApiKey(page.request, apiKeyId);
      }
    });

    test("malformed JSON body returns 400 instead of 500", async ({
      request,
    }) => {
      const routes = [
        "/api/logs",
        "/api/repos",
        "/api/notes",
        "/api/work-items",
      ];

      for (const route of routes) {
        const res = await request.post(route, {
          headers: {
            "x-api-key": apiKey,
            "content-type": "application/json",
          },
          data: "{malformed-json",
        });
        expect(res.status(), `Expected 400 on malformed JSON for ${route}`).toBe(
          400
        );
      }
    });

    test("invalid pagination params on admin endpoints return 400 instead of 500", async ({
      request,
    }) => {
      for (const query of [
        "?page=-1&limit=10",
        "?page=1&limit=-5",
        "?page=1.5&limit=10",
        "?page=1&limit=1000000",
      ]) {
        const logsRes = await request.get(`/api/admin/logs${query}`, {
          headers: { "x-api-key": apiKey },
        });
        expect(
          logsRes.status(),
          `Expected 400 for /api/admin/logs${query}`
        ).toBe(400);

        const usersRes = await request.get(`/api/admin/users${query}`, {
          headers: { "x-api-key": apiKey },
        });
        expect(
          usersRes.status(),
          `Expected 400 for /api/admin/users${query}`
        ).toBe(400);
      }
    });

    test("invalid enum/date query params return 400 instead of 500", async ({
      request,
    }) => {
      const checks = [
        "/api/ado?status=INVALID_STATUS",
        "/api/work-items?source=INVALID_SOURCE",
        "/api/logs?from=not-a-date",
        "/api/appraisal?quarter=FULL&year=-1",
      ];

      for (const url of checks) {
        const res = await request.get(url, {
          headers: { "x-api-key": apiKey },
        });
        expect(res.status(), `Expected 400 for ${url}`).toBe(400);
      }
    });

    test("DELETE on missing resource IDs returns 404 instead of 200", async ({
      request,
    }) => {
      const missingId = "nonexistent-id-000000";
      for (const route of [
        `/api/logs/${missingId}`,
        `/api/notes/${missingId}`,
        `/api/repos/${missingId}`,
        `/api/work-items/${missingId}`,
      ]) {
        const res = await request.delete(route, {
          headers: { "x-api-key": apiKey },
        });
        expect(res.status(), `Expected 404 for DELETE ${route}`).toBe(404);
      }
    });

    test("admin user endpoints return 404 for non-existent user ID", async ({
      request,
    }) => {
      const missingId = "nonexistent-user-000000";
      const usageRes = await request.get(
        `/api/admin/users/${missingId}/usage`,
        {
          headers: { "x-api-key": apiKey },
        }
      );
      expect(usageRes.status()).toBe(404);

      const updateRes = await request.put(`/api/admin/users/${missingId}`, {
        headers: { "x-api-key": apiKey },
        data: { monthlyBudgetUsd: 10 },
      });
      expect(updateRes.status()).toBe(404);
    });

    test("POST /api/repos rejects javascript: URLs", async ({ request }) => {
      const res = await request.post("/api/repos", {
        headers: { "x-api-key": apiKey },
        data: {
          name: "xss-test-repo",
          url: "javascript:alert(1)",
        },
      });
      expect(res.status()).toBe(400);
    });

    test("FULL year appraisal returns start and end within the requested year", async ({
      request,
    }) => {
      const res = await request.get("/api/appraisal?quarter=FULL&year=2026", {
        headers: { "x-api-key": apiKey },
      });
      expect(res.status()).toBe(200);
      const data = await res.json();
      expect(data.startDate ?? data.dateRange?.start).toMatch(/^2026-01-01/);
      expect(data.endDate ?? data.dateRange?.end).toMatch(/^2026-12-31/);
    });
  });
});
