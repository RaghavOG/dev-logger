# Phase 07 — What's left & recommended next steps

**Status:** Ongoing / planning

This document consolidates **everything still to do** and a **prioritized roadmap**
for taking DevLogger from "works locally" to "something you open every day in
production."

---

## Blockers before first real deploy

These must be done before the app runs for anyone other than a dev with a
hand-tuned `.env`.

| # | Task | Why |
| --- | --- | --- |
| 1 | **Run database setup** | `npm run db:push` or `npm run db:migrate` — `Conversation` / `ChatMessage` tables and all domain models must exist |
| 2 | **Fill OAuth secrets** | `AUTH_SECRET`, GitHub id/secret, Entra id/secret/issuer — without these, sign-in fails |
| 3 | **Fix empty env strings** | Zod rejects `AUTH_*=""`; remove keys or use real values (build currently fails on empty strings) |
| 4 | **Verify production build** | `npm run build` must pass after env is valid |
| 5 | **Deploy Postgres** | Vercel + Neon/Supabase/RDS; set `DATABASE_URL` |
| 6 | **Register OAuth callbacks** | `{origin}/api/auth/callback/github` and `…/microsoft-entra-id` |

---

## Feature gaps (by priority)

### P0 — Core loop completeness

| Feature | Current state | Suggested approach |
| --- | --- | --- |
| Log edit | Delete only | `PATCH /api/logs/[id]` + inline edit in `LogCard` |
| Prisma migrations | Schema only, no migration files | `npm run db:migrate` → commit `prisma/migrations/` |
| Automated tests | None | Start with `engagement.ts` + `log.service` unit tests |

### P1 — Retention (build on Phase 06)

| Feature | Why |
| --- | --- |
| Weekly recap on dashboard | "12 entries, 5 repos, longest streak 8" — reward without email |
| Milestone celebration | Brief modal when hitting 7-day streak / 25 entries |
| Longest streak in UI | Already computed; show in TodayHeader |
| Browser notification opt-in | "Haven't logged today" at 6pm (requires permission + service worker or simple email) |

### P2 — AI & data quality

| Feature | Why |
| --- | --- |
| Embedding backfill script | Existing rows may have empty `embedding[]` |
| Neo4j full rebuild | Admin action to `MERGE` all Postgres rows into graph |
| Streaming Ask responses | Better UX for long answers |
| RAG eval set | 10–20 golden Q&A pairs to catch regressions |

### P3 — Integrations

| Feature | Why |
| --- | --- |
| Scheduled sync (cron) | Daily pull of GitHub issues / ADO work items |
| GitHub PR / commit import | Richer auto-context for logs |
| Webhook-triggered sync | Near-real-time after push or work item update |
| Re-auth prompt | When OAuth refresh fails, show Settings banner |

### P4 — Product polish

| Feature | Why |
| --- | --- |
| Mobile-responsive sidebar | Collapsible nav for phone logging |
| Markdown in notes | Richer repo documentation |
| CSV / Markdown export | Portability beyond JSON |
| Log templates per repo | "Standup format" for a team repo |

---

## Technical debt

| Item | Risk | Fix |
| --- | --- | --- |
| `WorkItem @@unique([userId, source, externalRef])` with null refs | Duplicate manual items possible in edge cases | Partial unique index or sentinel `externalRef` for manual |
| No rate limiting on `/api/query` | LLM cost exposure | Middleware or Upstash rate limit |
| JWT sessions | Cannot revoke session server-side instantly | Accept for personal app; switch to DB sessions if needed |
| `next-auth` beta | Breaking changes possible | Pin version; watch v5 stable |
| No error boundary on graph page | Force-graph crash takes down page | React error boundary + fallback UI |

---

## Suggested build order (next 3 phases)

### Phase 08 — Ship-ready

1. Migrations + env cleanup + green build
2. Deploy to Vercel with Neon Postgres
3. OAuth apps registered for production URL
4. Smoke test: sign in → log → ask → export

### Phase 09 — Data trust

1. Log editing
2. Embedding backfill command (`npm run embed:backfill`)
3. Basic test suite for services
4. Health check in CI

### Phase 10 — Habit loop v2

1. Weekly recap card on dashboard
2. Milestone unlock toast/modal
3. Optional email reminder (Resend / SendGrid) for streak at risk
4. Onboarding: first-log wizard on empty Today page

---

## Definition of "done" for v1.0

A reasonable v1.0 milestone:

- [ ] User can sign in with GitHub or Microsoft
- [ ] User logs daily in under 30 seconds (Today page)
- [ ] Streak and nudges work without refresh
- [ ] Sync imports repos and work items
- [ ] Ask answers questions with citations from own history
- [ ] Export downloads all data
- [ ] Deployed on Vercel with managed Postgres
- [ ] `npm run build` passes in CI

Everything else (graph viz, multi-model picker, ADO PAT fallback, conversations)
is **v1.x** enhancement, not blocking v1.0.

---

## File index (quick reference)

```
docs/phases/                          ← you are here
src/lib/engagement.ts                 ← streak math
src/server/services/engagement.service.ts
src/components/engagement-provider.tsx
src/components/today-header.tsx
src/components/daily-log.tsx
src/components/nav-engagement.tsx
src/components/dashboard-engagement-banner.tsx
src/app/api/engagement/route.ts
```

For architecture detail, continue to use `docs/01`–`docs/12`.
