# Architecture

**Analysis Date:** 2026-04-12

## Pattern Overview

**Overall:** Layered mobile architecture — React Native (Expo Managed) with local-first data storage, Zustand global state, and no backend server.

**Key Characteristics:**
- Fully offline / local-first: all data lives on device in SQLite (`expo-sqlite`)
- No authentication server — PIN stored only in `expo-secure-store`, never transmitted
- Zustand stores act as the reactive bridge between SQLite reads and the UI
- Navigation is the outermost shell; auth state gates the entire app
- Services encapsulate all side-effectful operations (UPI deep links, notifications, CSV export)

## Layers

**Constants Layer:**
- Purpose: Design tokens and static lookup tables; zero runtime logic
- Location: `src/constants/`
- Contains: Color palette, typography scale, spacing/radius/shadow tokens, category list, UPI app registry
- Depends on: Nothing
- Used by: All other layers

**Database Layer:**
- Purpose: SQLite initialisation, singleton accessor, DDL migrations, named queries
- Location: `src/db/`
- Contains: `database.ts` (singleton `getDb()`, `initDatabase()`), `schema.ts` (CREATE TABLE DDL + QUERIES constants), planned `queries.ts` (parameterised query functions)
- Depends on: `expo-sqlite`
- Used by: Store layer, services layer

**Store Layer:**
- Purpose: Reactive in-memory state derived from SQLite; single source of truth for UI
- Location: `src/store/`
- Contains: `authStore.ts` (auth session), `transactionStore.ts` (gardenTotal, stackCount, recentBlooms), planned `settingsStore.ts` (dark mode, reminders, user profile)
- Depends on: Database layer (via `getDb()`), `zustand`
- Used by: Screens, hooks, navigation

**Services Layer (planned):**
- Purpose: Side-effectful operations isolated from UI
- Location: `src/services/` (not yet created)
- Planned files: `upiService.ts` (deep link construction + result read), `notificationService.ts` (expo-notifications scheduling), `exportService.ts` (CSV generation)
- Depends on: Database layer, `expo-linking`, `expo-notifications`, `expo-sharing`
- Used by: Screens

**Navigation Layer (planned):**
- Purpose: Auth-gating and screen routing
- Location: `src/navigation/` (not yet created)
- Planned files: `RootNavigator.tsx` (auth gate), `AuthStack.tsx`, `MainTabs.tsx` (6-item bottom nav), `types.ts` (param list types)
- Depends on: Store layer (authStore), `@react-navigation/*`
- Used by: `App.tsx`

**Screen Layer (planned):**
- Purpose: Full-page UI compositions; own their local state, call store refreshes and services
- Location: `src/screens/` (not yet created)
- Planned subdirectories: `auth/`, `garden/`, `pay/`, `status/`, `stack/`, `growth/`, `sanctuary/`
- Depends on: Store layer, services layer, components layer, hooks layer
- Used by: Navigation layer

**Component Layer (planned):**
- Purpose: Reusable UI primitives and domain components
- Location: `src/components/` (not yet created)
- Planned: `ui/` (Card, PillButton, CategoryChip, StatusDot, Toggle), `BloomRow.tsx`, `StackCard.tsx`, `BubbleChart.tsx`, `PinDots.tsx`
- Depends on: Constants layer
- Used by: Screen layer

**Hooks Layer (planned):**
- Purpose: Encapsulate derived data access and background timers
- Location: `src/hooks/` (not yet created)
- Planned: `useGardenTotal.ts`, `useStackCount.ts`, `useBubbleData.ts`, `useBackgroundTimer.ts` (5-min processing timeout poller)
- Depends on: Store layer, database layer
- Used by: Screen layer

**Utils Layer (planned):**
- Purpose: Pure functions with no side effects
- Location: `src/utils/` (not yet created)
- Planned: `formatCurrency.ts` (Indian ₹ formatting), `formatDate.ts`, `uuid.ts`, `upiValidator.ts`
- Depends on: Nothing
- Used by: All layers

## Data Flow

**UPI Payment Flow:**

1. User fills PayBridgeScreen form (amount, UPI ID, note, UPI app)
2. `upiService.ts` validates UPI ID format (via `upiValidator.ts`)
3. Transaction saved to SQLite with `status='processing'` via `queries.ts` BEFORE firing intent (data-safety rule)
4. `expo-linking` fires UPI deep link (`upi://pay?...`) to selected app
5. Callback result read; UPI response code mapped to `status` (`00`→`success`, `ZM`/`Z9`→`failed`, `BT`/`U09`/null→`processing`)
6. SQLite updated; if still `processing` → `in_stack=1` via 5-min background timer
7. Zustand store refreshed (`refreshGardenTotal`, `refreshStackCount`, `refreshRecentBlooms`)
8. Screens re-render via Zustand subscriptions

**Cash Entry Flow:**

1. User fills CashEntryScreen (amount, category, date, note)
2. Transaction inserted directly with `entry_type='cash'`, `status='success'`, `in_stack=0`
3. Zustand store refreshed
4. Garden total updates immediately

**Auth Flow:**

1. App launches → `App.tsx` calls `initDatabase()` and loads fonts
2. `RootNavigator` reads `authStore.isAuthenticated` and `authStore.hasPin`
3. If no PIN in `expo-secure-store` → `OnboardingScreen` → `PinSetupScreen`
4. If PIN exists → `PinUnlockScreen`; biometric prompt fires automatically
5. On success → `setAuthenticated(true)` → `MainTabs`
6. Log out → `logout()` clears `isAuthenticated` only; PIN stays in SecureStore

**State Management:**

- Zustand stores hold derived aggregates (totals, counts, recent rows) — not the full transaction list
- Full transaction list is queried directly from SQLite in History/Growth screens
- `useBackgroundTimer` (planned hook) polls every 60 seconds to promote stale `processing` rows to `in_stack=1`

## Key Abstractions

**Transaction:**
- Purpose: Central domain object representing all money movement (UPI or cash)
- Definition: `src/store/transactionStore.ts` (TypeScript interface)
- Fields: `entry_type`, `status`, `in_stack`, `category`, `amount`, `upi_response_code`
- Key invariants: cash always `status='success'`; garden total only sums `status='success'`; failed never shown in garden

**The Stack:**
- Purpose: Triage queue for unresolved UPI payments
- Represented by: `in_stack=1` flag on transaction rows in SQLite
- Badge driven by: `transactionStore.stackCount`
- Resolution: RESOLVE sets `status='success'`, `in_stack=0`; DISMISS sets `status='failed'`, `in_stack=0`

**Garden Total:**
- Purpose: Single monthly confirmed spending figure shown on home screen
- Derived from: `SUM(amount) WHERE status='success' AND month = currentMonth`
- Never includes processing, failed, or future months

**Auth Session:**
- Purpose: Gate access to app data without a server
- Mechanism: PIN stored in `expo-secure-store`; biometric via `expo-local-authentication`
- Session state in `authStore` is in-memory only (does not persist across process kill)

## Entry Points

**`index.ts`:**
- Location: `index.ts` (project root)
- Triggers: Expo runtime (`registerRootComponent`)
- Responsibilities: Registers `App` as root component; no other logic

**`App.tsx`:**
- Location: `App.tsx` (project root)
- Triggers: Called by Expo after `registerRootComponent`
- Responsibilities (planned): Load custom fonts via `expo-font`, call `initDatabase()`, render `RootNavigator`
- Current state: Placeholder scaffold only (no font loading or DB init yet)

## Error Handling

**Strategy:** Local validation before any side effect; SQLite writes before UPI intent; ambiguous UPI results treated as `processing` (never silently lost).

**Patterns:**
- UPI response codes explicitly mapped to `status` values (see PRODUCT.md §9); unknown/null codes → `processing`
- DB singleton throws a typed Error if accessed before `initDatabase()` completes
- Form validation errors surface as terracotta border + inline text (no modal popups for input errors)
- "Something wrong?" escape hatch on StatusScreen lets user manually mark a transaction as Stuck or Failed

## Cross-Cutting Concerns

**Logging:** No logging framework defined yet. Console logging expected during development only.

**Validation:** UPI ID format validated in `src/utils/upiValidator.ts` (planned); called by `upiService.ts` before any SQLite write.

**Authentication:** `authStore.isAuthenticated` checked by `RootNavigator` on every render. PIN stored exclusively in `expo-secure-store`. No JWT, no session token, no server.

**Theme:** Design tokens centralised in `src/constants/` (colors, typography, spacing, radius, shadow). Dark mode flag planned in `settingsStore`. No CSS-in-JS or styled-components — all styling via React Native `StyleSheet.create`.

**Font Loading:** `expo-font` must complete before app renders. `App.tsx` responsible for font load gate (planned — not yet implemented).

---

*Architecture analysis: 2026-04-12*
