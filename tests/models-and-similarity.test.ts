import test from "node:test";
import assert from "node:assert/strict";
import { rankBySimilarity, cosineSimilarity } from "../src/lib/similarity";
import { calculateLlmCost, usdToInr } from "../src/lib/llm-pricing";
import { copyToClipboard } from "../src/lib/clipboard";

test("cosineSimilarity and rankBySimilarity rank matching vectors highest", () => {
  assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([], [1, 0]), 0);

  const items = [
    { id: "a", vec: [0, 1] },
    { id: "b", vec: [1, 0] },
    { id: "c", vec: [] },
  ];
  const ranked = rankBySimilarity([1, 0], items, (i) => i.vec, 2);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].item.id, "b");
  assert.equal(ranked[0].score, 1);
});

test("calculateLlmCost and usdToInr compute non-negative pricing", () => {
  const cost = calculateLlmCost("gpt-4o-mini", 1000, 500);
  assert.ok(cost > 0);
  assert.ok(usdToInr(cost) > cost);
  assert.equal(calculateLlmCost("gpt-4o-mini", 0, 0), 0);
});

test("copyToClipboard returns false safely in non-browser environment", async () => {
  const ok = await copyToClipboard("hello");
  assert.equal(ok, false);
});
