# Phase 06 — Engagement & retention UX

**Status:** Done

## What was built

Goal: **make logging habitual** so users return daily and Ask/RAG has rich history to query.

### Streak & milestone engine

| File | Role |
| --- | --- |
| `src/lib/engagement.ts` | Pure functions: `computeStreak`, `computeMilestones`, `greetingForHour` |
| `src/server/services/engagement.service.ts` | DB queries: distinct log dates, today count, week count, totals |
| `GET /api/engagement` | Returns `EngagementStatsDto` for UI |

**Streak rules:**

- Consecutive calendar days with at least one log entry
- If logged today → streak counts backward from today
- If not logged today but logged yesterday → streak shown but **at risk**
- Milestones: first log, 7-day streak, 25 entries, 100 entries

### Shared engagement state

- `EngagementProvider` + `useEngagement()` — single fetch, refresh after every log
- Wired in `AppProviders` wrapping the full app layout (sidebar + main)
- Sidebar, Today header, nav links, and toasts all react without page reload

### Today page UX (`DailyLog`)

- **TodayHeader** — greeting, date, streak badge, milestone progress bar, "Log now" CTA
- **Quick starter chips** — Fixed bug, Shipped, Code review, Meeting, Deployed, Investigated
- **Streamlined composer** — repo upfront; date / work item / tags under "More options"
- **Remembers last repo** in `localStorage` (`devlogger-last-repo`)
- **⌘+Enter** to submit
- **Success pulse** animation + contextual toast (streak saved, day N, milestone almost unlocked)
- **Today's entries pinned**; older history collapsible under "Earlier"
- Friendly empty state with tips

### Retention nudges

| Component | Behavior |
| --- | --- |
| `NavEngagement` | Sidebar widget: streak 🔥, at-risk warning, or "haven't logged today" |
| `NavLinks` | Dot on **Today** link when not logged (amber pulse if streak at risk) |
| `DashboardEngagementBanner` | CTA on dashboard linking to Today when not logged |
| `ToastProvider` | Success toasts bottom-right after save |

### Navigation rename

- "Daily log" → **Today** in sidebar (primary daily habit surface)

## How

```
User logs entry
     │
     ▼
POST /api/logs → log.service (Postgres + embed + graph)
     │
     ▼
refreshEngagement() → GET /api/engagement
     │
     ├── TodayHeader updates streak / progress
     ├── NavEngagement updates sidebar
     ├── NavLinks removes nudge dot
     └── Toast shows contextual message
```

Toast copy uses **pre-log** streak state (`wasAtRisk`, `hadLoggedToday`) so "streak saved" still fires after the first log of the day.

## Why

- **Habit > features** — the best RAG system is useless if nobody logs; Duolingo-style streaks give a reason to open the app daily.
- **Low friction** — one sentence + optional repo is the minimum viable log; advanced fields hidden by default.
- **Immediate feedback** — pulse, toast, and sidebar update reinforce the action in the same second.
- **Contextual nudges, not nagging** — dashboard banner and nav dot only appear when you haven't logged; they disappear after one entry.
- **Shared provider** — avoids duplicate `/api/engagement` fetches and stale sidebar after save.

## What next (from this phase)

See [phase-07-whats-left-and-next.md](./phase-07-whats-left-and-next.md) for the consolidated roadmap.

## What's left from this phase

| Item | Notes |
| --- | --- |
| Achievement unlock animation | Milestones tracked; no celebration modal |
| Weekly recap | No "you logged 12 times this week" summary email or page |
| End-of-day reflection prompt | No scheduled nudge |
| Streak freeze / vacation | Strict calendar streak only |
| Longest streak display | Computed in `StreakInfo` but not shown in UI |
| Onboarding tour | Empty state text only; no guided first log |
