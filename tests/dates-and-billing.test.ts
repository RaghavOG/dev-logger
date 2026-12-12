import test from "node:test";
import assert from "node:assert/strict";
import { formatUtcDate } from "../src/lib/date";
import { getQuarterDateRange } from "../src/server/services/appraisal.service";
import { getCycleRange } from "../src/server/services/quota.service";

test("formatUtcDate formats UTC midnight dates without local timezone shift", () => {
  const d1 = new Date("2026-01-01T00:00:00.000Z");
  const d2 = new Date("2026-12-31T23:59:59.999Z");
  assert.equal(formatUtcDate(d1), "2026-01-01");
  assert.equal(formatUtcDate(d2), "2026-12-31");
  assert.equal(formatUtcDate("2026-03-15T00:00:00.000Z"), "2026-03-15");
});

test("getQuarterDateRange computes exact UTC boundaries including FULL year", () => {
  const full = getQuarterDateRange(2026, "FULL");
  assert.equal(full.start.toISOString(), "2026-01-01T00:00:00.000Z");
  assert.equal(full.end.toISOString(), "2026-12-31T23:59:59.999Z");
  assert.equal(full.label, "Full Year 2026");

  const q1 = getQuarterDateRange(2026, "Q1");
  assert.equal(q1.start.toISOString(), "2026-01-01T00:00:00.000Z");
  assert.equal(q1.end.toISOString(), "2026-03-31T23:59:59.999Z");

  const q4 = getQuarterDateRange(2026, "Q4");
  assert.equal(q4.start.toISOString(), "2026-10-01T00:00:00.000Z");
  assert.equal(q4.end.toISOString(), "2026-12-31T23:59:59.999Z");
});

test("getCycleRange respects quotaResetDay and clamps to month length", () => {
  // On 2026-05-10 with resetDay=15, cycle started 2026-04-15 and resets 2026-05-15
  const beforeReset = getCycleRange(15, new Date("2026-05-10T12:00:00.000Z"));
  assert.equal(beforeReset.start.toISOString(), "2026-04-15T00:00:00.000Z");
  assert.equal(beforeReset.nextReset.toISOString(), "2026-05-15T00:00:00.000Z");

  // On 2026-05-20 with resetDay=15, cycle started 2026-05-15 and resets 2026-06-15
  const afterReset = getCycleRange(15, new Date("2026-05-20T12:00:00.000Z"));
  assert.equal(afterReset.start.toISOString(), "2026-05-15T00:00:00.000Z");
  assert.equal(afterReset.nextReset.toISOString(), "2026-06-15T00:00:00.000Z");

  // Reset day 31 in February 2026 (28 days) clamps to Feb 28
  const febClamp = getCycleRange(31, new Date("2026-02-15T00:00:00.000Z"));
  assert.equal(febClamp.start.toISOString(), "2026-01-31T00:00:00.000Z");
  assert.equal(febClamp.nextReset.toISOString(), "2026-02-28T00:00:00.000Z");
});
