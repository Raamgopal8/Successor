# Successor — Mobile UI Version Conversion & Setup Plan

> **Objective:** Build a **separate Mobile UI Version** for Successor (`src/mobile/` + `MobileRoutes.jsx`) with native-feeling mobile ergonomics, while preserving **100% of current functional features, business logic, state, and backend integrations** without modification.

---

## 1. Core Architectural Principle: Shared Core, Separate Mobile UI

Successor already separates routing by runtime in `src/App.jsx` (`DesktopRoutes.jsx` vs. `WebRoutes.jsx`) and centralizes state, Firebase sync, timers, and AI/Calendar services in `src/context/AppContext.jsx` and `src/services/`.

We will extend this exact pattern by introducing a **dedicated Mobile Presentation Layer** that consumes the exact same context, hooks, and utilities:

```text
src/
├── context/AppContext.jsx          # SHARED (unchanged): Tasks, habits, timer, rollover, Firebase, AI
├── services/                       # SHARED (unchanged): aiGoalService, googleCalendar, updaterService
├── utils/                          # SHARED (unchanged): tauriBridge, taskParser, deviceUuid
├── hooks/                          # SHARED: useKeyboardShortcuts (desktop-only)
├── routes/
│   ├── DesktopRoutes.jsx           # Existing Desktop UI
│   ├── WebRoutes.jsx               # Existing Web Landing + Desktop Web UI
│   └── MobileRoutes.jsx            # NEW: Separate Mobile UI Router
├── component/                      # Existing Desktop/Web UI components (untouched)
└── mobile/                         # NEW: Entire Mobile UI Version
    ├── mobile.css                  # Safe-area insets, 100dvh, touch targets, bottom-sheet animations
    ├── layout/
    │   ├── MobileShell.jsx         # Top Bar + Bottom Nav Bar + Floating Action Button (+)
    │   └── BottomSheet.jsx         # Reusable touch-friendly modal/drawer replacement
    ├── hooks/
    │   ├── useViewportMode.js      # Mobile detection (Tauri mobile, viewport < 768px, ?ui=mobile)
    │   └── useSwipeAction.js       # Touch swipe gestures for task/habit cards
    ├── components/
    │   ├── MobileTaskCard.jsx      # Touch-friendly task card with quick-move & highlight actions
    │   ├── MobileTaskInspector.jsx # Bottom-sheet task editor (replaces 430px desktop side panel)
    │   ├── MobileHabitStrip.jsx    # Horizontal/compact habit tracker with shield refill
    │   ├── MobileZenTimer.jsx      # Full-screen mobile Focus / Zen Deck
    │   ├── MobileOverloadMeter.jsx # Compact overload guard indicator
    │   └── MobileRolloverBanner.jsx# Compact diagnostic banner + one-tap rebalance
    └── pages/
        ├── MobileLogin.jsx
        ├── MobileLoadingScreen.jsx
        ├── MobileDashboard.jsx
        ├── MobileBoard.jsx
        ├── MobileAnalytics.jsx
        └── MobileProfile.jsx
```

### What Stays 100% Unchanged
- **`src/context/AppContext.jsx`** (2,115 lines): All CRUD operations (`createTask`, `updateTask`, `deleteTask`, `moveTaskStatus`, `toggleTaskCompletion`, `createHabit`, `toggleHabit`, `refillHabitShield`, `autoBreakdownTask`), Pomodoro/Focus timer (`startTimer`, `pauseTimer`, `resetTimer`), `flowVelocityScore`, `dailyHighlightTasks`, `runDailyRolloverAndReset`, and Firebase Firestore listeners.
- **`src/services/*`**: `aiGoalService.js`, `googleCalendar.js`, `updaterService.js`.
- **`src/utils/tauriBridge.js`**: Already provides `isTauri()` detection and pure-JS fallbacks for `rebalanceNativeMissedTasks`, `getCircadianPeak`, `exportNativeReport`, etc.
- **`src/firebase.jsx` & `firestore.rules`**: Zero schema or auth changes.

---

## 2. Current Desktop-Coupled Patterns to Replace in Mobile UI

| Area | Current Desktop Implementation | Mobile UI Replacement |
| :--- | :--- | :--- |
| **Primary Navigation** | Fixed `w-64` `<aside>` sidebar + `pl-64` content offset in `dashboard.jsx`, `board.jsx`, `analytics.jsx`, `profile.jsx` | **Bottom Navigation Bar** (4 tabs: `Dashboard`, `Board`, `Analytics`, `Profile`) + compact **Top App Bar** |
| **Quick Capture (`C`)** | Keyboard shortcut `C` via `useKeyboardShortcuts.js` | **Floating Action Button (FAB `+`)** anchored above Bottom Nav + Top Bar trigger |
| **Kanban Board (`board.jsx`)** | 5 side-by-side columns + HTML5 `draggable`/`onDragStart` | **Column Switcher Tabs** (`Backlog`, `Ready`, `In Progress`, `Review`, `Completed`) + **Tap "Move to..." / Quick Status Pills** (HTML5 drag does not work on mobile touch) |
| **Board Inspector** | Sticky right `<aside className="w-[430px]">` | **Full-height Bottom Sheet (`MobileTaskInspector.jsx`)** |
| **Modals** | Centered desktop dialogs (`QuickCaptureModal`, `MorningPlanningModal`, `EveningShutdownModal`, `AiGoalPlannerModal`, `HabitManagerModal`, `LabelCustomizerModal`) | **Bottom Sheet wrappers** (`rounded-t-2xl`, `max-h-[90dvh]`, drag handle, keyboard-safe scroll) |
| **Zen Focus Deck (`F`)** | Desktop overlay modal | **Full-screen mobile Focus View** with large timer controls & lock-screen friendly layout |
| **Keyboard Shortcuts (`?`)** | `ShortcutsHelpModal.jsx` | Omitted on touch devices (or replaced with a brief Touch Gestures hint in Profile) |

---

## 3. Platform Detection & Routing Setup

### 3.1 Mobile Detection Utility (`src/mobile/hooks/useViewportMode.js`)
Determine whether to render `MobileRoutes` vs. `DesktopRoutes`/`WebRoutes`:
1. **Explicit Override (for testing & user preference):** Query param `?ui=mobile` / `?ui=desktop` persisted in `localStorage` (`successor_ui_mode`).
2. **Native Tauri Mobile:** Check if running inside Tauri on Android/iOS (via `navigator.userAgent` or Tauri OS plugin/bridge).
3. **Responsive Web / Mobile Browser:** `window.matchMedia("(max-width: 767px)")` listener so mobile browsers automatically receive `MobileRoutes` (while `/` on desktop web still serves `LandingPage`).

### 3.2 `src/App.jsx` & `src/routes/MobileRoutes.jsx`
Update `src/App.jsx` to route between:
- `isMobile` -> `<MobileRoutes />`
- `isDesktop` -> `<DesktopRoutes />`
- Otherwise -> `<WebRoutes />`

`MobileRoutes.jsx` mirrors all authenticated & legal routes from `DesktopRoutes.jsx`:
- `/` -> `<MobileLogin />`
- `/app` -> `<MobileLogin />` (for web mobile parity)
- `/loading` -> `<MobileLoadingScreen />`
- `/dashboard` -> `<MobileDashboard />`
- `/board` -> `<MobileBoard />`
- `/analytics` -> `<MobileAnalytics />`
- `/profile` -> `<MobileProfile />`
- `/privacy` -> `<Privacy />` (already responsive)
- `/terms` -> `<Terms />` (already responsive)
- `*` -> `<Navigate to="/" replace />`

---

## 4. Screen-by-Screen Mobile UI Design & Feature Parity

### 4.1 `MobileShell.jsx` (Shared Frame)
- **Top Bar (`h-14`, sticky, `pt-[env(safe-area-inset-top)]`):**
  - Left: Successor logo + current view title.
  - Right: Live Focus Timer pill (tap to open `MobileZenTimer` or toggle `startTimer`/`pauseTimer`), Flow Velocity / Streak badge.
- **Main Content Area:**
  - `pb-[calc(4.5rem+env(safe-area-inset-bottom))]` so content never hides behind the bottom nav or FAB.
- **Bottom Navigation Bar (`h-16`, fixed bottom, `pb-[env(safe-area-inset-bottom)]`):**
  - 4 destinations with `44px+` touch targets: **Today** (`/dashboard`), **Board** (`/board`), **Stats** (`/analytics`), **Profile** (`/profile`).
- **Floating Action Button (FAB):**
  - Opens `QuickCaptureModal` (Natural Language task parser) from any main screen.

### 4.2 `MobileDashboard.jsx` (Feature Parity with `dashboard.jsx`)
- **Segmented Sub-Tabs or Vertical Stack:**
  - **Overload & Rollover Strip:** Renders `MobileRolloverBanner` (algorithmic rebalancing trigger) & `MobileOverloadMeter`.
  - **Daily Highlights & Plan Lock:** Displays `dailyHighlightTasks`, toggle highlight star, and "Lock Plan" action.
  - **Focus & Circadian Card:** Current circadian peak window (`getCircadianPeak`), timer controls (`startTimer`, `pauseTimer`, `resetTimer`), and Schedule Customizer bottom sheet.
  - **Tasks Section:** Supports `taskViewMode` (`arrays` / `list`), completion toggle, priority badge, AI `autoBreakdownTask` trigger, and tap-to-inspect.
  - **Habits Section:** `MobileHabitStrip` + `HabitManagerModal` (create/edit/delete habits, `refillHabitShield`).
  - **Morning Planning & Evening Shutdown:** Accessible from quick-action pills at the top of Today view.

### 4.3 `MobileBoard.jsx` (Feature Parity with `board.jsx`)
- **Top Controls:** Search bar toggle, priority/label filter chips, "Hide Completed" toggle, AI Goal Planner button (`AiGoalPlannerModal`), Label Customizer button.
- **Status Column Tabs:** Sticky horizontal pill bar for `Backlog`, `Ready`, `In Progress`, `Review`, `Completed` with live task counts.
- **Task List for Active Column:**
  - Each `MobileTaskCard` shows title, priority, duration, label chip, Daily Highlight star, and a **Quick Move (`→`)** button + **Tap card** to open `MobileTaskInspector` bottom sheet.
  - **Delete Completed Tasks** action available in the `Completed` tab header.

### 4.4 `MobileAnalytics.jsx` (Feature Parity with `analytics.jsx`)
- 2-column KPI summary grid (`flowVelocityScore`, `completedTasksCount`, `activeTasksCount`, `highImpactCount`, `habitsCount`).
- Vertically stacked chart cards with `overflow-x-auto` where needed for wide timelines.
- **Export Executive Report** button calling `exportNativeReport(...)` (triggers native share/download on mobile).

### 4.5 `MobileProfile.jsx` (Feature Parity with `profile.jsx`)
- User avatar, `displayName`, `displayTitle`, edit profile form (`saveUserProfile`).
- Chronotype (`lark` / `falcon` / `owl`) & target focus blocks configuration.
- **Google Calendar Sync** (`googleCalendar.js` OAuth flow).
- **Label Customizer** (`LabelCustomizerModal`).
- **System & Diagnostics:** Device UUID, App Check config, UI Mode switcher (`Auto / Mobile / Desktop`).
- **Desktop Auto-Updater:** Conditionally hidden on mobile (`isTauriApp()` desktop-only).
- **Logout** button.

---

## 5. Viewport, Styling & Touch Ergonomics Setup

1. **`index.html` Updates:**
   - Update viewport meta tag for notched phones and virtual keyboards:
     ```html
     <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
     <meta name="theme-color" content="#4648d4" />
     <meta name="apple-mobile-web-app-capable" content="yes" />
     <meta name="apple-mobile-web-app-status-bar-style" content="default" />
     ```
   - Reuse existing Tailwind theme tokens already configured in `index.html`:
     `headline-xl-mobile`, `headline-lg-mobile`, `gutter-mobile`, `margin-mobile`, `surface`, `primary`, `on-surface`, etc.

2. **`src/mobile/mobile.css`:**
   - Use `min-height: 100dvh` instead of `100vh` to avoid mobile browser address-bar clipping.
   - Safe-area padding helpers (`pt-safe`, `pb-safe`) using `env(safe-area-inset-*)`.
   - Minimum `44px × 44px` interactive hit targets, `touch-action: manipulation` (removes 300ms tap delay), and `-webkit-tap-highlight-color: transparent`.

---

## 6. Native Mobile & PWA Packaging Setup

### 6.1 Tauri v2 Mobile (Android & iOS)
The repository already uses `@tauri-apps/cli` v2 and includes `src-tauri/icons/android/` and `src-tauri/icons/ios/`. To enable native mobile builds:

1. **Gate Desktop-Only Rust Plugins (`src-tauri/Cargo.toml` & `src-tauri/src/lib.rs`):**
   - `tauri-plugin-updater` is desktop-only in Tauri v2. Move it under `[target.'cfg(not(any(target_os = "android", target_os = "ios")))'.dependencies]` in `Cargo.toml`, and guard its `.plugin(...)` registration in `src-tauri/src/lib.rs` with `#[cfg(desktop)]`.
   - Add `#[cfg_attr(mobile, tauri::mobile_entry_point)]` on `pub fn run()` in `src-tauri/src/lib.rs`.
2. **Initialize Tauri Mobile Targets:**
   - **Android:** Ensure Android SDK, NDK, and Rust targets (`aarch64-linux-android`, `armv7-linux-androideabi`, `x86_64-linux-android`) are installed, then run:
     ```bash
     npm run tauri android init
     npm run tauri android dev
     npm run tauri android build
     ```
   - **iOS (macOS only):** Ensure Xcode & Rust iOS targets (`aarch64-apple-ios`, `aarch64-apple-ios-sim`) are installed, then run:
     ```bash
     npm run tauri ios init
     npm run tauri ios dev
     npm run tauri ios build
     ```
3. **Capabilities:** Add `src-tauri/capabilities/mobile.json` (or include mobile platforms in `default.json`) with `core:default` and `opener:default`.
4. **HMR on Physical Devices:** `vite.config.js` already reads `TAURI_DEV_HOST` for WebSocket HMR over LAN.

### 6.2 Mobile Web / PWA (Firebase Hosting)
`firebase.json` already deploys `dist/` with SPA rewrites to `/index.html`.
- Add `public/manifest.json` (app name, icons from `src/assets/logo.png`, `display: "standalone"`, `theme_color: "#4648d4"`).
- Link `<link rel="manifest" href="/manifest.json" />` in `index.html` so mobile users can "Add to Home Screen" immediately without waiting for app store distribution.

---

## 7. Phased Implementation Roadmap

### Phase 1: Foundation & Routing
- [ ] Add `viewport-fit=cover` and mobile/PWA meta tags to `index.html` + create `public/manifest.json`.
- [ ] Create `src/mobile/mobile.css` with `100dvh`, safe-area utilities, and touch target rules.
- [ ] Create `src/mobile/hooks/useViewportMode.js` and `src/routes/MobileRoutes.jsx`.
- [ ] Wire `MobileRoutes` into `src/App.jsx` alongside `DesktopRoutes` and `WebRoutes`.
- [ ] Build `src/mobile/layout/MobileShell.jsx` and `src/mobile/layout/BottomSheet.jsx`.

### Phase 2: Core Screens (Login, Dashboard, Board)
- [ ] Build `MobileLogin.jsx` and `MobileLoadingScreen.jsx`.
- [ ] Build `MobileDashboard.jsx` + `MobileHabitStrip.jsx`, `MobileOverloadMeter.jsx`, `MobileRolloverBanner.jsx`.
- [ ] Build `MobileBoard.jsx` + `MobileTaskCard.jsx` + `MobileTaskInspector.jsx` (bottom-sheet editor + tap-to-move status switcher).

### Phase 3: Secondary Screens & Mobile Modals
- [ ] Build `MobileAnalytics.jsx` (responsive KPIs, stacked charts, report export).
- [ ] Build `MobileProfile.jsx` (settings list, chronotype, Google Calendar sync, UI mode switcher, logout).
- [ ] Build `MobileZenTimer.jsx` and wrap existing modals (`QuickCaptureModal`, `AiGoalPlannerModal`, `MorningPlanningModal`, `EveningShutdownModal`, `HabitManagerModal`, `LabelCustomizerModal`) in `BottomSheet` presentation when on mobile.

### Phase 4: Tauri v2 Mobile Build Setup
- [ ] Gate `tauri-plugin-updater` behind `#[cfg(desktop)]` in `src-tauri/Cargo.toml` and `src-tauri/src/lib.rs`.
- [ ] Add `#[cfg_attr(mobile, tauri::mobile_entry_point)]` to `src-tauri/src/lib.rs`.
- [ ] Run `npm run tauri android init` and verify `npm run tauri android dev` on emulator/device.

### Phase 5: Verification & Feature Parity QA
- [ ] Verify desktop (`DesktopRoutes`) and web landing (`WebRoutes`) remain 100% unchanged.
- [ ] Test all core flows on mobile viewport (`375×812`, `390×844`) and Android/iOS:
  - Auth (Login / Logout / Loading)
  - Task CRUD, NL Quick Capture, Priority, Highlight, Rollover Rebalance, AI Breakdown
  - Board column switching, status moves, search/filter, delete completed
  - Habits toggle, creation, shield refill
  - Focus Timer & Zen Mode
  - Analytics charts & report export
  - Google Calendar sync & Profile settings
