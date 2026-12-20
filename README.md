<div align="center">

# Kairos

**What deserves your *attention* today?**

A calm, tactile, offline-first to-do web app where task priority is felt as **colour temperature** in OKLCH space — warming naturally as deadlines approach.

[![Live Demo](https://img.shields.io/badge/Live_Demo-kairos--todo.vercel.app-FF6B35?style=for-the-badge&logo=vercel&logoColor=white)](https://kairos-todo.vercel.app)

![React 19](https://img.shields.io/badge/React-19-141414?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-141414?style=flat-square&logo=typescript&logoColor=3178C6)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4_(OKLCH)-141414?style=flat-square&logo=tailwindcss&logoColor=38BDF8)
![Vite](https://img.shields.io/badge/Vite-6-141414?style=flat-square&logo=vite&logoColor=646CFF)
![Offline First](https://img.shields.io/badge/Offline_First-Cloud_Sync_Ready-141414?style=flat-square)

</div>

---

## Overview

In ancient Greek, **Kairos** (*καιρός*) means *"the right, opportune moment"* — qualitative time rather than raw clock ticks.

Most to-do apps fall into one of two traps: either they flatten every task into an identical grey list where urgent work disappears, or they overwhelm you with red badges, nested folders, and ten buttons per row. **Kairos** takes a different approach:

- **Zero logins, offline-first + private cross-device sync:** Saves locally in `localStorage` instantly and optionally syncs across your phone and laptop using an isolated private sync code & 1-tap pair link.
- **Thermal priority ("Heat"):** Priority is encoded as perceptual colour temperature using **OKLCH** and updates dynamically over time.
- **Calm, purposeful motion:** Every animation has a physical job — expanding the same element in place, dimming distractions during deep work, or radiating a circular dark-mode wipe from the exact button you tapped.

---

## Visual Tour

### 1. Light & Dark Themes — with Circular View Transitions Wipe

Kairos ships with a warm-tinted 11-step OKLCH neutral ramp (soft layered shadows in Light Mode; luminous inner borders in Dark Mode). Toggling the theme triggers a **circular `clip-path` wipe** via the View Transitions API radiating from the exact centre of the sun/moon button, with zero flash on reload and automatic `prefers-reduced-motion` fallback.

| Light Mode | Dark Mode |
| :---: | :---: |
| ![Kairos Light Mode](./docs/kairos-light.png) | ![Kairos Dark Mode](./docs/kairos-dark.png) |

---

### 2. Natural-Language Quick Add & Inline Card Morphing

Adding a task takes under 3 seconds via the `56px` Quick-Add bar. A tiny hand-written natural-language parser extracts priority, due date/time, reminder offsets, and tags live as you type:

- `Prepare live demo tomorrow 5pm !now #portfolio` → Priority **Now**, Due **Tomorrow 5:00 PM**, Reminder **10m before**, Tag **#portfolio**
- `Submit lab report in 2h @10m #uni` → Due **2 hours from now**, Reminder **10m before**, Tag **#uni**
- `Review notes fri morning !later` → Priority **Later**, Due **Friday 9:00 AM**

Clicking any task card **expands that same card in place** (shared layout morph — no jarring page jump or separate modal) to edit notes, heat priority, due date/time, reminders, tags, or safely delete via an **800ms hold-to-confirm** button.

![Quick Add Natural Language Preview & Inline Card Editor](./docs/kairos-quickadd-editor.png)

---

### 3. Focus Mode ("Stage the Focus") & Button-to-Progress Timer

Tap the focus target icon on any task (or press `F`) to **stage** that single task front-and-centre while the rest of the workspace dims to `25%` opacity with `blur(8px)` and becomes non-interactive.

Pressing **Start focus** morphs the button itself into a live **OKLCH gradient progress pill** that fills left-to-right over your session (`5m`, `15m`, `25m`, or `45m`). The timer computes remaining time directly from wall-clock timestamps (`endAtMs`), so it never drifts and survives page refreshes cleanly.

![Focus Mode Stage & Button-to-Progress Timer](./docs/kairos-focus.png)

---

### 4. In-Built Reminders & Calm Overdue Rescheduling

Kairos includes an offline reminder scheduler that ticks every 15 seconds while open and persists `remindedAt` per task so notifications never duplicate after reload:

- **Origin-aware Reminders popover:** Scales out from the top-bar bell icon, showing the next 24 hours of scheduled alerts with quick **Snooze 10m**, **Done**, and **Mute/Unmute** controls.
- **Browser Notifications + In-App Fallback:** Explains *why* before calling `Notification.requestPermission()`, and always pairs alerts with an interactive in-app toast (**Done** / **Snooze 10 min**) plus an optional offline Web Audio bell chime.
- **Calm Overdue Banner:** If tasks slip past while the app was closed, one gentle banner summarizes them with a single-tap **Move to today** action.

![Origin-Aware Reminders Popover](./docs/kairos-reminders.png)

---

### 5. Built-In OKLCH Design System (`/design`)

Visit `/design` (or open **Menu → Design system**) to inspect every design token live in both themes: the 11-step warm neutral ramp, perceptual OKLCH heat gradients (`linear-gradient(in oklch, ...)`), typography scale (`12 / 14 / 16 / 20 / 28 / 44`), alpha borders, matched-weight `<Icon />`, blurred `<SwapIcon />`, `HoldButton`, and origin-aware `Popover`.

![Kairos Design System Showcase](./docs/kairos-design-system.png)

---

### 6. Responsive Mobile Ergonomics

On phone-width viewports (`360px`–`430px`), lanes stack into a clean single column, stats and filter pills wrap without horizontal clipping, and the `56px` Quick-Add bar pins to the bottom thumb zone (Fitts's Law). Touch users can also **swipe right** on any task to complete it or **swipe left** to reveal Snooze & Delete with rubber-band elastic resistance.

<p align="center">
  <img src="./docs/kairos-mobile.png" alt="Kairos Mobile Responsive View" width="320" />
</p>

---

## How the Thermal "Heat" Model Works

Instead of static priority flags, every open task has an **effective heat** computed continuously in [`src/lib/heat.ts`](src/lib/heat.ts):

| Lane | Core OKLCH Accent | Meaning | Automatic Warming Rule |
| :--- | :--- | :--- | :--- |
| **Now** | `oklch(0.72 0.17 35)` (Hot Coral) | Urgent & imminent | Any task overdue or due within **3 hours** automatically heats up into **Now** (overdue tasks float to the top with a subtle warm glow). |
| **Next** | `oklch(0.82 0.13 85)` (Warm Gold) | Queued for today | Any **Later** task due within **24 hours** gently warms into **Next** with a `Warming` indicator. |
| **Later** | `oklch(0.74 0.11 235)` (Calm Teal) | Unhurried horizon | Stays cool until its deadline approaches; ambient headline glow behind *"What deserves your attention today?"* also shifts warmer as your **Now** count rises. |

**Auto-prioritised ordering:** Overdue first → Effective priority (`Now` → `Next` → `Later`) → Earliest due time → Creation order.

---

## Keyboard Shortcuts & Gestures

| Input | Action |
| :--- | :--- |
| `N` | Focus Quick-Add bar |
| `/` | Focus Search input |
| `F` | Stage the top priority task in Focus Mode |
| `T` | Trigger circular Dark Mode Wipe |
| `Ctrl+K` / `⌘K` | Open Quick Command Palette |
| `Space` *(on focused card)* | Complete / reopen task (with pulse ring + haptic) |
| `Enter` *(on focused card)* | Expand card inline editor |
| `Esc` | Collapse editor, close popover, or exit Focus Mode |
| **Swipe right** *(touch / trackpad)* | Complete task with rubber-band resistance |
| **Swipe left** *(touch / trackpad)* | Reveal **Snooze 10m** & **Hold to delete** |
| **Press & hold (800ms)** | Confirm destructive actions (Delete / Clear Completed) |

---

## Architecture & Tech Stack

- **Frontend:** Vite 6, React 19, TypeScript 5.8 (strict mode)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`), OKLCH design tokens (`src/styles/tokens.css`), adaptive alpha borders (`oklch(from var(--fg) l c h / alpha)`)
- **Motion:** `motion` (Framer Motion) for shared-element `layoutId`, drag gestures, springs, and `AnimatePresence`
- **State & Storage:** Zustand 5 with `persist` middleware (`kairos-v1` for tasks & settings, `kairos-focus-v1` for focus sessions)
- **Icons & Dates:** `lucide-react` (locked to `strokeWidth={1.75}` via `<Icon />`), `date-fns`
- **Fonts:** `Inter` + italic `Instrument Serif` (reserved strictly for the single italic headline word *attention*)

```text
src/
├── components/           # Primitives: Button, IconButton, Pill, Card, Input, Popover, Toast,
│                         # Icon, SwapIcon, HoldButton, DecodeText
├── features/
│   ├── tasks/            # TopBar, QuickAddBar, PriorityLane, TaskCard, FilterBar,
│   │                     # StatsStrip, SkeletonLanes, EmptyState, AmbientHeatGlow, CommandPalette
│   ├── reminders/        # useReminderScheduler, RemindersPopover, OverdueBanner
│   ├── focus/            # FocusStage, ProgressButton
│   └── design/           # DesignShowcase (/design route)
├── hooks/                # useTheme (View Transitions wipe), useReducedMotion,
│                         # useKeyboardShortcuts, useRubberBandScroll
├── lib/                  # heat.ts, nlParser.ts, sound.ts (Web Audio chime), cn.ts
├── store/                # useTaskStore.ts, useFocusStore.ts
└── styles/               # tokens.css, global.css
```

---

## UX Laws & Design Decisions

| Principle | How Kairos Applies It |
| :--- | :--- |
| **Fitts's Law** | Large `56px` Quick-Add bar pinned to the mobile thumb zone (`bottom-3`) and centred on desktop; interactive targets ≥ `44px` on mobile / ≥ `36px` on desktop; destructive **Hold to delete** buttons kept physically apart from primary completion actions. |
| **Hick's Law** | Strictly **3 lanes** (`Now`, `Next`, `Later`), **4 primary filter pills** (`All`, `Today`, `Upcoming`, `Done`), and at most **3 visible actions** per collapsed card (complete, focus, `...` menu). Secondary metadata & controls live inside the inline expanded editor. |
| **Doherty Threshold** | Every tap responds in `<100ms` (press scale / sliding active pill indicator), and filter switches hand off through lane-shaped shimmering skeletons within `~320ms` (`<400ms`). |
| **Accessibility** | Independent WCAG AA contrast tokens for Light and Dark modes, adaptive alpha-border `:focus-visible` rings, skip-to-tasks landmark link, explicit form label bindings, full keyboard equivalents for every gesture, and complete `prefers-reduced-motion` degradation. |
| **Offline & Privacy** | Zero telemetry, zero logins, zero network dependencies for core functionality (even the reminder chime is synthesized offline via Web Audio API), with one-click JSON export and import. |

---

## Craft & Motion Technique Map

| Technique | Implementation |
| :--- | :--- |
| **Dark mode wipe** | [`src/hooks/useTheme.ts`](src/hooks/useTheme.ts) & [`src/styles/global.css`](src/styles/global.css) |
| **Text decode** | [`src/components/DecodeText.tsx`](src/components/DecodeText.tsx) |
| **One italic word in headline** | [`src/App.tsx`](src/App.tsx) (`Instrument Serif` on *attention*, timed to decode last) |
| **Expand the same element** | [`src/features/tasks/TaskCard.tsx`](src/features/tasks/TaskCard.tsx) & [`src/features/focus/FocusStage.tsx`](src/features/focus/FocusStage.tsx) |
| **Stage the focus** | [`src/features/focus/FocusStage.tsx`](src/features/focus/FocusStage.tsx) & [`src/App.tsx`](src/App.tsx) |
| **Button to progress** | [`src/features/focus/ProgressButton.tsx`](src/features/focus/ProgressButton.tsx) |
| **Blurred icon swaps (`<SwapIcon />`)** | [`src/components/SwapIcon.tsx`](src/components/SwapIcon.tsx) |
| **Matched icon weights (`<Icon />`)** | [`src/components/Icon.tsx`](src/components/Icon.tsx) (`strokeWidth={1.75}`, scale `16 / 20 / 24`) |
| **Pulse to confirm** | [`src/features/tasks/TaskCard.tsx`](src/features/tasks/TaskCard.tsx) & [`src/features/focus/ProgressButton.tsx`](src/features/focus/ProgressButton.tsx) |
| **Swipe actions & rubber band** | [`src/features/tasks/TaskCard.tsx`](src/features/tasks/TaskCard.tsx), [`src/features/tasks/PriorityLane.tsx`](src/features/tasks/PriorityLane.tsx), [`src/hooks/useRubberBandScroll.ts`](src/hooks/useRubberBandScroll.ts) |
| **Hold to confirm (800ms)** | [`src/components/HoldButton.tsx`](src/components/HoldButton.tsx) |
| **Origin-aware menus** | [`src/components/Popover.tsx`](src/components/Popover.tsx) |
| **Reveal with masks & masked edges** | [`src/styles/global.css`](src/styles/global.css), [`src/features/tasks/TaskCard.tsx`](src/features/tasks/TaskCard.tsx), [`src/features/tasks/EmptyState.tsx`](src/features/tasks/EmptyState.tsx) |
| **Tap pill → skeleton handoff** | [`src/features/tasks/FilterBar.tsx`](src/features/tasks/FilterBar.tsx) & [`src/features/tasks/SkeletonLanes.tsx`](src/features/tasks/SkeletonLanes.tsx) |
| **OKLCH tokens, gradients & alpha borders** | [`src/styles/tokens.css`](src/styles/tokens.css) & [`src/features/tasks/AmbientHeatGlow.tsx`](src/features/tasks/AmbientHeatGlow.tsx) |

---

## Getting Started

### Run Locally

```bash
git clone https://github.com/baranik-16/kairos-todo.git
cd kairos-todo
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

### Deploy on Vercel (Free) & Enable Phone ↔ Laptop Cloud Sync

[`vercel.json`](vercel.json) is pre-configured to route `/api/sync` to the Vercel Serverless Function while serving the SPA on all other routes:

1. Import `baranik-16/kairos-todo` in [Vercel](https://vercel.com) (auto-detects **Vite**, `npm run build` → `dist`).
2. To enable automatic two-way sync across your phone and laptop browsers:
   - Open your project in the **Vercel Dashboard → Storage → Create Database → Upstash Redis** (Free tier, \$0).
   - Connect it to your project (Vercel automatically injects `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` or `KV_REST_API_*`).
   - Trigger a **Redeploy** from the Deployments tab (or push a new commit).
3. In Kairos, click the **Cloud** icon in the top bar → **Start syncing this device** → copy the **Pair link** and open it once on your phone. Tasks, deadlines, completions, and deletions now merge automatically across devices.
