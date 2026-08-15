# LLM Costing, Token Tracking & Quota Architecture

This document describes how DevLogger tracks token consumption, calculates exact costs (USD & Indian Rupees ₹), enforces per-engineer quotas, and manages administrative controls.

---

## 1. Token Tracking & Rate Matrix

Token rates are defined per 1 Million tokens in [`src/lib/llm-pricing.ts`](file:///Users/raghavsingla/Desktop/code/dev-logger/src/lib/llm-pricing.ts).

### Model Rates (USD & INR with $1 = ₹87.50):

| Model | Provider | Input / 1M Tokens ($) | Output / 1M Tokens ($) | Input / 1M Tokens (₹) | Output / 1M Tokens (₹) |
|---|---|---|---|---|---|
| **`gpt-4o-mini`** | OpenAI | $0.15 | $0.60 | ₹13.13 | ₹52.50 |
| **`gpt-4o`** | OpenAI | $2.50 | $10.00 | ₹218.75 | ₹875.00 |
| **`text-embedding-3-small`** | OpenAI | $0.02 | $0.00 | ₹1.75 | — |
| **`claude-3-5-sonnet`** | Anthropic | $3.00 | $15.00 | ₹262.50 | ₹1,312.50 |
| **`deepseek-r1`** | DeepSeek | $0.55 | $2.19 | ₹48.13 | ₹191.63 |
| **`ollama/*`** | Local / Self-Hosted | $0.00 | $0.00 | ₹0.00 | ₹0.00 |

---

## 2. Cost Calculation Formula

```typescript
inputCostUsd = (promptTokens / 1_000_000) * model.inputPer1M;
outputCostUsd = (completionTokens / 1_000_000) * model.outputPer1M;
totalCostUsd = inputCostUsd + outputCostUsd;

costInr = totalCostUsd * 87.50;
```

When an LLM call finishes (RAG query, embedding, standup, appraisal), usage is written to PostgreSQL:
```prisma
model LlmCallLog {
  id               String       @id @default(cuid())
  userId           String
  model            String
  provider         String
  endpoint         String       // "RAG_QUERY" | "EMBEDDING" | "STANDUP" | "APPRAISAL"
  promptTokens     Int
  completionTokens Int
  totalTokens      Int
  costUsd          Float
  latencyMs        Int
  status           LlmStatus    // "SUCCESS" | "FAILED" | "RATE_LIMITED" | "QUOTA_EXCEEDED"
  createdAt        DateTime     @default(now())
}
```

---

## 3. Per-User Quota Enforcement

### Schema Fields (`User` table):
- `monthlyBudgetUsd` (Float, default $10.00 ≈ ₹875)
- `tokenQuotaMonthly` (Int, default 500,000)
- `isQuotaBlocked` (Boolean, default false)
- `quotaResetDay` (Int, default 1)

### Pre-Flight Quota Gate (`assertUserWithinQuota`):
Before any LLM invocation executes:
1. **Global Killswitch**: Checks `SystemSetting.findUnique({ key: 'global_llm_killswitch' })`. If active, throws 403 immediately.
2. **Account Block**: If `user.isQuotaBlocked == true`, throws `QuotaExceededError`.
3. **Budget Limit**: Aggregates `LlmCallLog.costUsd` for the current month. If `currentMonthSpend >= user.monthlyBudgetUsd`, blocks call.
4. **Token Limit**: Aggregates `LlmCallLog.totalTokens` for the current month. If `currentMonthTokens >= user.tokenQuotaMonthly`, blocks call.

---

## 4. Admin Governance Deck (`/admin`)

- **Role Levels**: `USER`, `ADMIN` (Manager), `SUPER_ADMIN` (Platform Owner).
- **Run-rate & Month Forecast**:
  $$\text{Daily Run Rate (₹)} = \frac{\text{Current Month Spend (₹)}}{\text{Current Day of Month}}$$
  $$\text{Projected Month Spend (₹)} = \text{Daily Run Rate} \times \text{Total Days in Month}$$
- **1-Click Rupee Tier Presets**:
  - Standard: ₹500 / month (500k tokens)
  - Senior: ₹1,500 / month (1.5M tokens)
  - Staff: ₹3,500 / month (4M tokens)
- **Live Audit Stream & CSV Export**: Real-time log inspection and audit export with both INR and USD columns.
