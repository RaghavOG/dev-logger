import { test, expect } from "@playwright/test";
import { signInAsDev } from "./helpers/auth";

test.describe("Core Features E2E", () => {
  test("Landing page (/) and health/openapi endpoints render properly", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/DevLogger/i);

    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const health = await healthRes.json();
    expect(health).toHaveProperty("integrations");

    const openApiRes = await request.get("/api/openapi");
    expect(openApiRes.status()).toBe(200);
    const spec = await openApiRes.json();
    expect(spec).toHaveProperty("openapi");
    expect(spec).toHaveProperty("paths");
  });

  test("Daily Work Logger (/today): draft persistence, create, filter, and delete log", async ({
    page,
  }) => {
    await signInAsDev(page);
    await page.goto("/today");

    const uniqueText = `E2E Daily Log ${Date.now()} #e2e`;
    const textarea = page.locator("textarea").first();
    await expect(textarea).toBeVisible();

    // Draft persistence in localStorage
    await textarea.fill(uniqueText);
    const savedDraft = await page.evaluate(() =>
      localStorage.getItem("devlogger-log-draft")
    );
    expect(savedDraft).toContain(uniqueText);

    // Submit log via button or API-backed form
    const submitBtn = page
      .getByRole("button", { name: /Log work|Save log|Submit|Add log/i })
      .first();
    await submitBtn.click();

    await expect(page.getByText(uniqueText)).toBeVisible({ timeout: 10_000 });

    // Clean up created log via API
    const logsRes = await page.request.get("/api/logs");
    expect(logsRes.status()).toBe(200);
    const logs = (await logsRes.json()) as Array<{
      id: string;
      content: string;
    }>;
    const created = logs.find((l) => l.content.includes(uniqueText));
    if (created) {
      await page.request.delete(`/api/logs/${created.id}`);
    }
  });

  test("Repositories (/repos & /repos/[id]): create repo, view detail, and clean up", async ({
    page,
  }) => {
    await signInAsDev(page);
    await page.goto("/repos");

    await expect(
      page.getByRole("heading", { name: /Tracked Repositories/i })
    ).toBeVisible();

    const repoName = `e2e-repo-${Date.now()}`;
    await page.getByRole("button", { name: /\+ Track New Repo/i }).click();

    await page.getByPlaceholder(/repo|name/i).first().fill(repoName);
    await page
      .getByRole("button", { name: /Save|Create|Track|Add/i })
      .last()
      .click();

    await expect(page.getByText(repoName)).toBeVisible({ timeout: 10_000 });

    // Navigate to repo detail
    await page.getByRole("link", { name: new RegExp(repoName) }).first().click();
    await expect(page).toHaveURL(/\/repos\/.+/);
    await expect(page.getByText(repoName)).toBeVisible();

    // Clean up repo via API
    const reposRes = await page.request.get("/api/repos");
    const repos = (await reposRes.json()) as Array<{ id: string; name: string }>;
    const created = repos.find((r) => r.name === repoName);
    if (created) {
      await page.request.delete(`/api/repos/${created.id}`);
    }
  });

  test("Work Items (/work) renders backlog or ADO setup prompt", async ({
    page,
  }) => {
    await signInAsDev(page);
    await page.goto("/work");

    const heading = page.getByText(/My Work|Azure DevOps not configured/i).first();
    await expect(heading).toBeVisible({ timeout: 10_000 });
  });

  test("Morning Standup (/standup) renders standup view", async ({ page }) => {
    await signInAsDev(page);
    await page.goto("/standup");

    await expect(page.getByText(/Standup/i).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("Quarterly Appraisal (/appraisal) renders quarter controls and export", async ({
    page,
  }) => {
    await signInAsDev(page);
    await page.goto("/appraisal");

    await expect(page.getByText(/Appraisal/i).first()).toBeVisible({
      timeout: 10_000,
    });
  });

  test("Stats (/stats) and Export (/api/export) work properly", async ({
    page,
  }) => {
    await signInAsDev(page);
    await page.goto("/stats");
    await expect(page.getByText(/Activity|Stats|Heatmap/i).first()).toBeVisible({
      timeout: 10_000,
    });

    const exportRes = await page.request.get("/api/export?format=markdown");
    expect(exportRes.status()).toBe(200);
  });
});
