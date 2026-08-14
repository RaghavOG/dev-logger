# Phase 10 — LLM Costing, Per-User Quotas & Admin Governance Deck

This phase implemented enterprise-grade **LLM financial observability, per-engineer token budget enforcement, three-tier role-based access control (RBAC)**, and a dedicated **Admin Command Center (`/admin`)**.

---

## 1. What was built

### A. Three-Tier Role-Based Access Control (RBAC)
* Added `UserRole` enum (`USER`, `ADMIN`, `SUPER_ADMIN`) to the Prisma data model.
* Role-based route & navigation protection:
  - `USER`: Regular engineer. Can log work, query AI RAG, view personal spend/quotas in `/settings`, but cannot see or access `/admin` or `/api/admin/*`.
  - `ADMIN`: Engineering Manager / Team Lead. Access to `/admin`, viewing org-wide spend analytics, user quotas, and live audit streams.
  - `SUPER_ADMIN`: CTO / VP of Eng / Platform Owner. Can promote/demote users to Admin/Super Admin, manage pricing policies, and reset user quotas.

### B. Standardized LLM Pricing & Cost Engine
* Module: `src/lib/llm-pricing.ts`
* Real-time calculation of exact dollar spend ($ USD) per invocation based on standardized pricing per 1 Million tokens:
  - `gpt-4o-mini`: $0.15 input / $0.60 output
  - `gpt-4o`: $2.50 input / $10.00 output
  - `claude-3-5-sonnet`: $3.00 input / $15.00 output
  - `text-embedding-3-small`: $0.02 input
  - `deepseek-r1`: $0.55 input / $2.19 output
  - `ollama/*` / Local models: $0.00 (Self-hosted)

### C. Quota Management & Budget Control Service
* Service: `src/server/services/quota.service.ts`
* Tracks monthly budget (`monthlyBudgetUsd`) and monthly token limits (`tokenQuotaMonthly`).
* Pre-execution assertion: `assertUserWithinQuota(userId)` checks current billing cycle spend against user budget and blocks overages with `429 Quota Exceeded`.
* Call tracking: `recordLlmUsage(userId, data)` logs exact prompt/completion tokens, latency (ms), USD cost, endpoint, and status to `LlmCallLog`.

### D. In-Depth Admin Command Deck (`/admin`)
* **Tab 1: Spend Analytics & Overview**: KPI metric cards (Total Spend, Total Tokens, Call Count, Active Users, Avg Latency), model cost distribution bars, 30-day daily spend history trend, and Top Spenders leaderboard.
* **Tab 2: User Quota & Role Governance**: User table with search and role filters, monthly budget ($) and token limits, live spend progress bars, and modal for role promotion, budget editing, blocking, and quota resets.
* **Tab 3: Live LLM Audit Stream**: Real-time table of recent LLM invocations with model badge, endpoint tag, token count, cost in USD (e.g. `$0.00042`), latency (ms), and status (`200 OK` vs `FAILED`).
* **Tab 4: Model Pricing Matrix**: Live table of all model pricing rates.

### E. Personal Quota Transparency in `/settings`
* Displays user's personal monthly dollar budget, token consumption, percentage utilized progress bars, and billing cycle reset date.

---

## 2. Key Files

| File | Purpose |
| :--- | :--- |
| `prisma/schema.prisma` | Added `UserRole`, `LlmCallLog`, `SystemSetting`, and user quota fields |
| `src/lib/llm-pricing.ts` | Rates table and `calculateLlmCost()` utility |
| `src/server/services/quota.service.ts` | Budget checking, usage aggregation, and usage recording |
| `src/server/services/admin.service.ts` | Org stats, user management, and audit log queries |
| `src/server/auth-helpers.ts` | `requireAdmin()`, `requireSuperAdmin()`, API key resolver |
| `src/app/api/admin/stats/route.ts` | `GET /api/admin/stats` |
| `src/app/api/admin/users/route.ts` | `GET /api/admin/users`, `PUT /api/admin/users/[id]` |
| `src/app/api/admin/logs/route.ts` | `GET /api/admin/logs` |
| `src/app/api/quota/route.ts` | `GET /api/quota` (User personal usage endpoint) |
| `src/components/admin-view.tsx` | Full 4-tab interactive admin governance interface |
| `src/app/(app)/admin/page.tsx` | Admin page route |

---

## 3. Why it was built this way (Engineering Rationale)

1. **Pre-Execution Quota Assertion**: Rather than detecting budget overruns after expensive LLM queries complete, `assertUserWithinQuota()` validates the user's current billing cycle spend *before* initiating OpenAI/Anthropic network calls.
2. **Hidden Admin Surface**: Exposing admin controls or financial metrics to normal developers creates UI noise and security confusion. Restricting `/admin` navigation strictly to `ADMIN` and `SUPER_ADMIN` roles ensures clean separation of concerns.
3. **Exact Fractional Dollar Precision**: Storing `costUsd` as floating point values rounded to 6 decimals (e.g. `$0.000042` for a 200-token embedding) guarantees precise organizational accounting without rounding errors accumulating over thousands of daily developer queries.
4. **Personal Quota Transparency**: Engineers are much more mindful of their token usage when they can see their live monthly budget progress bar in `/settings`.

---

## 4. What comes next

* Automated email/Slack budget alerts when a user hits 80% or 95% of their monthly quota.
* Departmental / Team-level cost center tagging.
