# Kairos

> **Kairos** *(Greek: "the right moment")* — a calm, tactile, offline-first to-do web app where priority is felt as **colour temperature** in OKLCH space and warms naturally as deadlines approach.

![Kairos Light Mode](./docs/kairos-light.png)

![Kairos Dark Mode](./docs/kairos-dark.png)

---

## The Heat Concept

Most task managers flatten everything into identical grey checkboxes or shout with harsh red badges. **Kairos** replaces flat urgency with **Heat** built natively in **OKLCH**:

- **Now** (`oklch(0.72 0.17 35)`) — warm hot coral/amber for urgent work and approaching deadlines.
- **Next** (`oklch(0.82 0.13 85)`) — neutral-warm soft gold/sand for what is queued today.
- **Later** (`oklch(0.74 0.11 235)`) — cool calm blue/teal for unhurried horizon work.

Heat is **living, not static**: as a task's due time draws near, its effective heat rises automatically—so a task placed in **Later** gently warms into **Next** within 24 hours and into **Now** within 3 hours. Overdue items float cleanly to the top with a subtle warm glow and a calm one-tap reschedule banner.

---

## Core Features

- **Natural-Language Quick Add (`56px` target):** Type `"Call mom tomorrow 6pm !now #family @10m"` and see live parsed preview chips before pressing Enter.
- **Thermal Priority Lanes:** Auto-sorted **Now / Next / Later** lanes (overdue → effective heat → due time → creation time) with an ambient OKLCH headline glow that warms with your active **Now** load.
- **Inline Card Morphing:** Tap any task to expand **that same card in place** into its full editor (notes, priority segmented control, due picker, reminder selector, tag, hold-to-confirm delete).
- **In-Built Offline Reminders:** 15-second scheduler while open with persisted `remindedAt` (no duplicate firing after refresh), friendly pre-permission prompt for Browser Notifications, in-app interactive toast fallback (**Done** / **Snooze 10 min**), optional Web Audio chime, and an origin-aware 24h Reminders panel.
- **Focus Mode ("Stage the Focus"):** Pick any task to stage it front-and-centre while the workspace dims to 25% with `blur(8px)`. The **Start focus** button morphs directly into an OKLCH gradient progress pill backed by wall-clock timestamps (zero drift, survives reload).
- **Dark Mode Wipe:** Circular View Transitions reveal expanding radially from the exact centre of the theme toggle button, with zero FOUC on load and graceful reduced-motion fallback.
- **Offline-First Local Persistence & JSON Backup:** Stored in `localStorage` (`kairos-v1` and `kairos-focus-v1`) with single-click JSON export and import.
- **Keyboard Shortcuts & Command Palette:** `N` new task, `/` search, `F` focus top task, `T` toggle theme wipe, `Ctrl+K` / `⌘K` command palette, plus card shortcuts (`Space` complete, `Enter` expand, `Esc` collapse).

---

## Tech Stack

- **Vite 6 + React 19 + TypeScript 5.8**
- **Tailwind CSS v4** (`@tailwindcss/vite`, native OKLCH colour space & `@theme` scale)
- **Motion** (`motion/react`) for shared-element layout transitions, spring physics, and drag gestures
- **Zustand 5** with `persist` middleware for localStorage persistence
- **lucide-react** (strictly unified `1.75px` stroke weight via `<Icon />`)
- **date-fns** for lightweight date/time formatting and natural-language parsing
- **Typography:** `Inter` for clean UI + italic `Instrument Serif` reserved strictly for the headline accent word (*attention*)

---

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. You can also visit `/design` (or open **Menu → Design system**) to inspect all OKLCH tokens, gradients, typography steps, and interactive primitives in both themes.

### Production Build & Preview

```bash
npm run build
npm run preview
```

### Deploying

- **Vercel:** Connect the GitHub repository directly—`vercel.json` is pre-configured with SPA rewrites so `/design` and all routes work out of the box.
- **GitHub Pages:** Set `base: '/kairos-todo/'` in `vite.config.ts`, run `npm run build`, and publish `dist/`.

---

## UX Decisions

| Principle | Implementation in Kairos |
| :--- | :--- |
| **Fitts's Law** | `56px`-tall Quick-Add bar fixed at thumb reach on mobile (`bottom-3`) and top-centre on desktop; primary targets ≥ `44px` on mobile / ≥ `36px` on desktop; destructive **Hold to delete** actions separated cleanly from primary completion controls. |
| **Hick's Law** | Exactly 3 priority lanes (**Now / Next / Later**), 4 primary filter pills (**All / Today / Upcoming / Done**), and at most 3 visible actions per collapsed task card (complete, focus, overflow menu); all advanced fields live inside the inline expanded card. |
| **Doherty Threshold** | Every tap acknowledges instantaneously (`<100ms` active scale / sliding pill indicator) and completes filter handoffs via shimmering lane-shaped skeletons within `~320ms` (`<400ms`). |
| **Accessibility** | WCAG AA contrast tokens tuned independently for light and dark OKLCH themes; visible alpha-border `:focus-visible` rings; skip-to-tasks link; bound form labels & ARIA roles; full keyboard alternatives for every gesture; complete `prefers-reduced-motion` fallbacks. |
| **Product Decisions** | First-launch seeding populates 5 realistic demo tasks once (`hasSeeded` flag). Natural-language inputs with an explicit clock time automatically arm a 10-minute reminder unless overridden (`@at`, `@1h`, `@1d`). System colour preference is respected on first load via an inline pre-hydration script in `index.html`, then saved on toggle. |

---

## UI Technique Checklist

| Technique | Where It Lives |
| :--- | :--- |
| **Pulse to confirm** | Expanding thermal ring + `navigator.vibrate(10)` on task completion ([TaskCard.tsx](src/features/tasks/TaskCard.tsx)) and focus session end ([ProgressButton.tsx](src/features/focus/ProgressButton.tsx)) |
| **Expand the same element** | Shared `layout` / `layoutId` morph from task card → inline editor ([TaskCard.tsx](src/features/tasks/TaskCard.tsx)) and task card → Focus Stage ([FocusStage.tsx](src/features/focus/FocusStage.tsx)) |
| **Crossfade icons with blur / Blurred icon swaps** | Single reusable `<SwapIcon />` ([SwapIcon.tsx](src/components/SwapIcon.tsx)) used for theme toggle, checkbox, play/pause, quick-add plus/clear, reminder bell, and chime toggle |
| **Rubber band past the edge** | `dragElastic={0.2}` on card swipes ([TaskCard.tsx](src/features/tasks/TaskCard.tsx)), elastic lane overscroll ([PriorityLane.tsx](src/features/tasks/PriorityLane.tsx)), and page overscroll spring ([useRubberBandScroll.ts](src/hooks/useRubberBandScroll.ts)) |
| **Reveal with masks** | `clip-path` mask sweeps on staggered card entry/exit ([TaskCard.tsx](src/features/tasks/TaskCard.tsx)), overdue banner ([OverdueBanner.tsx](src/features/reminders/OverdueBanner.tsx)), toasts ([Toast.tsx](src/components/Toast.tsx)), and empty-state SVG ([EmptyState.tsx](src/features/tasks/EmptyState.tsx)) |
| **Stage the focus** | Centred shared-element task card with 25% dim + `blur(8px)` workspace backdrop ([App.tsx](src/App.tsx), [FocusStage.tsx](src/features/focus/FocusStage.tsx)) |
| **Dark mode wipe (Mandatory)** | View Transitions circular `clip-path` reveal originating at the exact centre of the theme toggle ([useTheme.ts](src/hooks/useTheme.ts), [global.css](src/styles/global.css)) |
| **Text decode** | `requestAnimationFrame` glyph scramble resolver ([DecodeText.tsx](src/components/DecodeText.tsx)) on top-bar brand, home headline (timed so italic *attention* lands last), lane headers, and empty states |
| **Swipe actions** | Horizontal `motion` drag right to complete and drag left to reveal Snooze 10m + Hold-to-Delete ([TaskCard.tsx](src/features/tasks/TaskCard.tsx)) |
| **Alpha borders** | `oklch(from var(--fg) l c h / 0.07–0.32)` adaptive borders & focus rings everywhere ([tokens.css](src/styles/tokens.css)) |
| **OKLCH colours and gradients** | Warm 10-step neutral ramp, thermal heat accents, and `linear-gradient(in oklch, ...)` headers, progress fills, and headline glow ([tokens.css](src/styles/tokens.css), [AmbientHeatGlow.tsx](src/features/tasks/AmbientHeatGlow.tsx)) |
| **Matched icon weights** | Enforced single `strokeWidth={1.75}` and `16 / 20 / 24` size scale via `<Icon />` ([Icon.tsx](src/components/Icon.tsx)) |
| **Masked edges** | `.masked-edges` CSS `mask-image` fade on scrollable lanes, menus, reminders panel, and command palette ([global.css](src/styles/global.css)) |
| **One italic word in headline** | `"What deserves your *attention* today?"` with `Instrument Serif` italic strictly on *attention* ([App.tsx](src/App.tsx)) |
| **Hold to confirm** | 800ms hold button with left-to-right OKLCH gradient fill and spring-back cancellation on Delete and Clear Completed ([HoldButton.tsx](src/components/HoldButton.tsx)) |
| **Tap pill → skeleton handoff** | Sliding pill indicator → shimmering lane skeletons → blurred crossfade within `<320ms` ([FilterBar.tsx](src/features/tasks/FilterBar.tsx), [SkeletonLanes.tsx](src/features/tasks/SkeletonLanes.tsx), [App.tsx](src/App.tsx)) |
| **Button to progress** | `"Start focus"` morphs into a live left-to-right OKLCH gradient progress pill with tabular countdown ([ProgressButton.tsx](src/features/focus/ProgressButton.tsx)) |
| **Origin-aware menu** | Portal popovers computing `transform-origin` from the trigger element's bounding rect ([Popover.tsx](src/components/Popover.tsx)) |
| **Keyboard shortcuts & Command palette** | Global shortcuts (`N`, `/`, `F`, `T`, `Ctrl+K`) ([useKeyboardShortcuts.ts](src/hooks/useKeyboardShortcuts.ts), [CommandPalette.tsx](src/features/tasks/CommandPalette.tsx)) |
