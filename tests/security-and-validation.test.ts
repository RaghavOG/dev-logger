import test from "node:test";
import assert from "node:assert/strict";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isSafeHttpUrl, safeHttpUrl } from "../src/lib/url";
import { createRepoSchema } from "../src/server/services/repo.service";
import { withErrorHandling } from "../src/server/api-utils";
import {
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
} from "../src/server/auth-helpers";
import { QuotaExceededError } from "../src/server/services/quota.service";

test("URL sanitization blocks javascript: and data: URIs while allowing http/https", () => {
  assert.equal(isSafeHttpUrl("https://github.com/org/repo"), true);
  assert.equal(isSafeHttpUrl("http://localhost:3000/test"), true);
  assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
  assert.equal(isSafeHttpUrl("JAVASCRIPT:alert(1)"), false);
  assert.equal(isSafeHttpUrl("data:text/html,<script>alert(1)</script>"), false);
  assert.equal(isSafeHttpUrl("vbscript:msgbox(1)"), false);
  assert.equal(isSafeHttpUrl("not-a-url"), false);

  assert.equal(safeHttpUrl("  https://dev.azure.com/org/proj  "), "https://dev.azure.com/org/proj");
  assert.equal(safeHttpUrl("javascript:alert(document.cookie)"), null);
  assert.equal(safeHttpUrl(null), null);
});

test("createRepoSchema rejects unsafe URLs and accepts valid http/https or empty string", () => {
  assert.equal(
    createRepoSchema.safeParse({ name: "my-repo", url: "javascript:alert(1)" }).success,
    false
  );
  assert.equal(
    createRepoSchema.safeParse({ name: "my-repo", url: "https://github.com/org/my-repo" }).success,
    true
  );
  assert.equal(
    createRepoSchema.safeParse({ name: "my-repo", url: "" }).success,
    true
  );
});

test("withErrorHandling maps domain, validation, JSON, and Prisma errors to proper HTTP statuses", async () => {
  const cases: Array<{ err: unknown; expectedStatus: number }> = [
    { err: new UnauthorizedError(), expectedStatus: 401 },
    { err: new ForbiddenError(), expectedStatus: 403 },
    { err: new NotFoundError(), expectedStatus: 404 },
    { err: new QuotaExceededError("Limit reached", 10, 10), expectedStatus: 429 },
    { err: new SyntaxError("Unexpected token"), expectedStatus: 400 },
    { err: Object.assign(new Error("Missing"), { code: "P2025" }), expectedStatus: 404 },
    { err: Object.assign(new Error("Duplicate"), { code: "P2002" }), expectedStatus: 409 },
    { err: new Error("Boom"), expectedStatus: 500 },
  ];

  for (const { err, expectedStatus } of cases) {
    const wrapped = withErrorHandling(async () => {
      throw err;
    });
    const res = await wrapped();
    assert.equal(res.status, expectedStatus);
  }

  const zodWrapped = withErrorHandling(async () => {
    z.object({ name: z.string() }).parse({});
    return NextResponse.json({ ok: true });
  });
  const zodRes = await zodWrapped();
  assert.equal(zodRes.status, 400);
});
