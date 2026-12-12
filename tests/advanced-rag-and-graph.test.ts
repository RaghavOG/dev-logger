import test from "node:test";
import assert from "node:assert/strict";
import { lexicalBm25Score, rankHybridRrf } from "../src/lib/similarity";
import {
  CIRCUIT_COOLDOWN_MS,
  isCircuitOpen,
  resetCircuit,
  tripCircuit,
} from "../src/lib/ai/client";
import { extractSymbolsAndImports } from "../src/server/services/code-graph.service";
import { refineRequestSchema } from "../src/server/services/refine.service";

test("Hybrid RRF ranks exact ticket/symbol matches and dense matches above unrelated items", () => {
  const items = [
    { id: "1", text: "Fixed Redis timeout in #10492 auth-service", vec: [0.2, 0.8] },
    { id: "2", text: "Updated CSS button padding in landing page", vec: [0, 1] },
    { id: "3", text: "JWT token revocation cache cleanup", vec: [0.95, 0.05] },
  ];

  const hits = rankHybridRrf({
    query: "#10492 auth-service",
    queryEmbedding: [1, 0],
    items,
    getEmbedding: (i) => i.vec,
    getText: (i) => i.text,
    limit: 3,
  });

  assert.equal(hits.length, 2);
  assert.equal(hits[0].item.id, "1");
  assert.ok(lexicalBm25Score("#10492", items[0].text) > 0);
});

test("LLM circuit breaker opens on trip and closes after 60s cooldown", () => {
  const key = "https://example.com/v1::test-model";
  resetCircuit(key);
  assert.equal(isCircuitOpen(key, 1000), false);

  tripCircuit(key, 1000);
  assert.equal(isCircuitOpen(key, 1000 + CIRCUIT_COOLDOWN_MS - 1), true);
  assert.equal(isCircuitOpen(key, 1000 + CIRCUIT_COOLDOWN_MS), false);
});

test("extractSymbolsAndImports extracts functions, classes, and imports for TS, Python, and Java", () => {
  const ts = extractSymbolsAndImports(
    "src/auth.ts",
    `import { prisma } from "./prisma";
     export async function verifyUser() {}
     export class AuthManager {}`
  );
  assert.equal(ts.language, "typescript");
  assert.ok(ts.symbols.some((s) => s.name === "verifyUser" && s.kind === "function"));
  assert.ok(ts.symbols.some((s) => s.name === "AuthManager" && s.kind === "class"));
  assert.deepEqual(ts.imports, ["./prisma"]);

  const py = extractSymbolsAndImports(
    "app/main.py",
    `from app.db import Session\ndef handle_request():\n    pass\nclass Worker:\n    pass`
  );
  assert.equal(py.language, "python");
  assert.ok(py.symbols.some((s) => s.name === "handle_request"));
  assert.ok(py.symbols.some((s) => s.name === "Worker"));

  const java = extractSymbolsAndImports(
    "Service.java",
    `import com.acme.Repo;\npublic class BillingService {}`
  );
  assert.equal(java.language, "java");
  assert.ok(java.symbols.some((s) => s.name === "BillingService"));
});

test("refineRequestSchema validates all Refine AI stages", () => {
  assert.equal(
    refineRequestSchema.safeParse({ stage: "questions", idea: "Add RRF search" }).success,
    true
  );
  assert.equal(
    refineRequestSchema.safeParse({ stage: "invalid", idea: "Add RRF search" }).success,
    false
  );
});
