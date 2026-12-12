import type { Page, APIRequestContext } from "@playwright/test";
import { expect } from "@playwright/test";

/**
 * Sign in via the Developer credentials button on /signin.
 */
export async function signInAsDev(page: Page): Promise<void> {
  await page.goto("/signin");
  const devBtn = page.getByRole("button", { name: /Continue as Developer/i });
  await expect(devBtn).toBeVisible();
  await devBtn.click();
  await page.waitForURL(/\/(today|dashboard)/, { timeout: 15_000 });
}

/**
 * Create a temporary API key using the authenticated browser context's cookies.
 */
export async function createTempApiKey(
  request: APIRequestContext,
  name = "playwright-e2e-temp"
): Promise<{ id: string; key: string }> {
  const res = await request.post("/api/keys", {
    data: { name },
  });
  expect(res.status()).toBe(201);
  const body = await res.json();
  return { id: body.id, key: body.key };
}

export async function deleteTempApiKey(
  request: APIRequestContext,
  id: string
): Promise<void> {
  await request.delete(`/api/keys/${id}`);
}
