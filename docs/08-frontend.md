# Frontend

Next.js App Router, React 19, Tailwind CSS v4. No component library and no
animation library — the design system is ~200 lines of CSS in
`src/app/globals.css`, which keeps the bundle lean and every visual
decision inspectable.

## Pages

| Route | File | Purpose |
| --- | --- | --- |
| `/signin` | `app/signin/page.tsx` | Provider buttons (server actions calling Auth.js `signIn`) |
| `/` | `app/(app)/page.tsx` → `daily-log.tsx` | Composer + timeline grouped by day |
| `/repos` | `app/(app)/repos/page.tsx` → `repos-view.tsx` | Repo cards, create form, import button |
| `/repos/[id]` | `app/(app)/repos/[id]/page.tsx` → `repo-detail.tsx` | Tabs: Logs / Work items / Notes |
| `/ask` | `app/(app)/ask/page.tsx` → `ask-view.tsx` | Chat-style Q&A with sources |
| `/graph` | `app/(app)/graph/page.tsx` → `graph-view.tsx` | Force-directed knowledge graph |

Pattern: **pages are server components** that render a heading and mount one
client component; **client components own their data** via the typed
`api()` fetch helper (`lib/api-client.ts`) and DTO types (`types/api.ts`).
State is plain `useState`/`useEffect` with a `refresh()` callback per view —
deliberate simplicity over a query library for this app's size.

## Design system (`globals.css`)

### Tokens

Dark theme driven by CSS custom properties, exposed to Tailwind through the
v4 `@theme inline` block (`bg-surface`, `text-muted`, `border-border-soft`,
`text-accent`, …):

- background `#0b0d12` with two fixed radial gradient glows (indigo top-right,
  violet bottom-left) for depth;
- surfaces `#12151d` / `#191d28`, border `#262b3a`;
- accent pair `#6d7cff → #9d6dff` used as a gradient for primary actions
  and the brand mark.

### Primitives (CSS classes, used everywhere)

| Class | What it gives |
| --- | --- |
| `.card` | Rounded surface with a subtle top-light gradient; transitions pre-wired |
| `.card-hover` | Lift on hover: `translateY(-2px)`, accent border, soft shadow |
| `.input` | Dark input with accent focus ring (`box-shadow` ring, not outline) |
| `.btn-primary` | Accent gradient, glow shadow, brightens on hover, `scale(0.97)` press |
| `.btn-ghost` | Bordered secondary button with accent hover tint |
| `.badge` | Pill; colored variants live in `components/badges.tsx` |
| `.skeleton` | Shimmer loading placeholder (animated gradient sweep) |
| `.typing-dot` | Bouncing dots for the Ask "thinking" indicator |
| `.text-gradient` | Accent-gradient clipped text (brand) |
| `.glow` | Slow pulsing glow (logo) |

### Motion system

All animation is CSS keyframes with the `cubic-bezier(0.16, 1, 0.3, 1)`
("ease-out-quint") curve — fast start, soft landing:

- `.animate-fade-up` / `.animate-fade-in` / `.animate-scale-in` — entrances
  for page content, empty states, dialogs;
- `.stagger` — child items fade up with incremental delays (40ms steps,
  capped after the 10th child) — used for log timelines, repo grids, lists;
- page transitions: the authenticated `<main>` wraps children in
  `.animate-fade-up`, so every navigation gets a subtle entrance;
- tab switches in repo detail re-mount the panel with `key={tab}` +
  `.animate-fade-up`;
- micro-interactions: nav links slide 2px right on hover with an animated
  active-indicator bar; buttons compress on press; delete affordances fade
  in on card hover (`group-hover`).

**Accessibility**: a `prefers-reduced-motion` block collapses every
animation/transition to ~0ms, and `::selection`, focus rings, and scrollbar
styling are tuned for the dark palette.

## Graph rendering

`react-force-graph-2d` is loaded with `next/dynamic` + `ssr: false`
(it needs `window`). Custom `nodeCanvasObject` draws colored circles sized
by node importance and only paints text labels when zoomed in (or for
Developer/Repo nodes), keeping big graphs legible. Colors match the legend
chips above the canvas.

## Shared UI helpers

- `components/badges.tsx` — `TypeBadge` (BUG red / STORY green / TASK sky),
  `StatusBadge` (OPEN amber / IN_PROGRESS indigo / DONE green), `TagBadge`.
- `components/nav-links.tsx` — sidebar nav with inline SVG icons (no icon
  package) and pathname-based active state.
- `components/sync-button.tsx` — the import trigger with per-provider
  result/error report.
