# Architecture Patterns

**Project:** Financial Wellness Companion
**Researched:** 2026-04-12
**Confidence:** MEDIUM — based on training data for React Navigation v7, Expo SDK 54, expo-sqlite New Architecture. Web verification was unavailable. Flags noted per topic.

---

## Recommended Architecture

The existing layered model (constants → db → store → services → screens) is sound. The guidance below fills in the unbuilt layers: navigation auth gate, query layer, background timer, UPI callback, notifications, export, and component boundaries.

```
App.tsx
  └── RootNavigator.tsx           ← reads authStore only; never reads SQLite directly
        ├── AuthStack.tsx         ← conditional: no PIN or not authenticated
        │     ├── OnboardingScreen
        │     ├── PinSetupScreen
        │     └── PinUnlockScreen
        └── MainTabs.tsx          ← conditional: authenticated
              ├── GardenScreen
              ├── PayBridgeScreen / CashEntryScreen
              ├── StackScreen
              ├── GrowthScreen
              └── SanctuaryScreen
```

---

## 1. Auth Gate — RootNavigator Pattern

### Recommended: Conditional navigator swap (no programmatic navigation)

React Navigation v7 continues the pattern introduced in v6 where you do NOT call `navigation.navigate('Main')` after login. Instead, RootNavigator re-renders when Zustand auth state changes and React Navigation swaps the navigator tree automatically. This avoids navigation state leaks and stale stack history.

**Confidence:** HIGH — this is the officially documented auth flow pattern for React Navigation (stable across v5, v6, v7).

```tsx
// src/navigation/RootNavigator.tsx
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { AuthStack } from './AuthStack';
import { MainTabs } from './MainTabs';

export function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasPin = useAuthStore((s) => s.hasPin);

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}
```

**Why this is clean:**
- `RootNavigator` is the only file that reads auth state for routing — no other navigator or screen should branch on `isAuthenticated`.
- When `authStore.logout()` sets `isAuthenticated = false`, React Navigation unmounts `MainTabs` and mounts `AuthStack` — no navigation call needed.
- The `hasPin` flag controls which screen `AuthStack` shows first: no PIN → `Onboarding`; PIN exists → `PinUnlock`. This logic belongs in `AuthStack.tsx`, not `RootNavigator.tsx`.

```tsx
// src/navigation/AuthStack.tsx
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../store/authStore';

const Stack = createNativeStackNavigator();

export function AuthStack() {
  const hasPin = useAuthStore((s) => s.hasPin);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!hasPin ? (
        <>
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          <Stack.Screen name="PinSetup" component={PinSetupScreen} />
        </>
      ) : (
        <Stack.Screen name="PinUnlock" component={PinUnlockScreen} />
      )}
    </Stack.Navigator>
  );
}
```

**Biometric auto-prompt rule:** `PinUnlockScreen` fires `expo-local-authentication` in a `useEffect` on mount. On success, call `authStore.setAuthenticated(true)`. On failure or cancellation, show the 6-dot PIN fallback — no navigation call needed.

**Pitfall to avoid:** Do not put `NavigationContainer` inside `AuthStack` or `MainTabs`. There must be exactly one `NavigationContainer` at the root. Any nested navigator uses `createNativeStackNavigator` / `createBottomTabNavigator` without wrapping in another container.

---

## 2. SQLite Query Layer — Service Layer Pattern

### Recommended: Queries in `src/db/queries.ts`, consumed by services and Zustand actions

**Confidence:** HIGH — this separation is the standard for New Architecture expo-sqlite (synchronous `useSQLiteContext` hook or direct `db.runSync`/`db.getFirstSync` calls in non-React contexts).

**Decision:** Do NOT put SQL in hooks or in Zustand actions directly. Keep SQL strings and parameterised functions in the database layer (`src/db/queries.ts`). Services and store actions call these functions. Hooks only call stores.

```
src/db/queries.ts          ← all parameterised SQL functions (sync, for New Arch)
src/services/upiService.ts ← calls queries.ts, then refreshes store
src/store/transactionStore.ts ← actions call queries.ts for aggregates
src/hooks/useGardenTotal.ts  ← reads Zustand store; does NOT call SQLite directly
```

**Why not queries in hooks?**
Hooks run in the React render cycle. Running SQLite reads synchronously in hooks (even with New Architecture sync API) on every render causes jank. The store acts as a cache — hooks subscribe to already-computed values.

**Why not queries in Zustand actions only?**
Store actions work fine for aggregate refreshes (total, count). But services like `upiService.ts` need to insert a transaction before firing the intent — that's a write that doesn't cleanly belong in a store action (it has side effects beyond state). A shared `queries.ts` layer lets both services and stores call the same parameterised functions without duplication.

**New Architecture sync API (expo-sqlite SDK 54):**
```typescript
// src/db/queries.ts
import { getDb } from './database';

export function insertTransaction(tx: NewTransaction): number {
  const db = getDb();
  const result = db.runSync(
    `INSERT INTO transactions (id, entry_type, amount, ...) VALUES (?, ?, ?, ...)`,
    [tx.id, tx.entry_type, tx.amount, ...]
  );
  return result.lastInsertRowId;
}

export function getGardenTotal(month: string): number {
  const db = getDb();
  const row = db.getFirstSync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) as total FROM transactions
     WHERE status = 'success' AND strftime('%Y-%m', created_at) = ?`,
    [month]
  );
  return row?.total ?? 0;
}

export function promoteStaleProcessing(cutoffMs: number): number {
  const db = getDb();
  const result = db.runSync(
    `UPDATE transactions SET in_stack = 1
     WHERE status = 'processing' AND in_stack = 0
     AND created_at < ?`,
    [cutoffMs]
  );
  return result.changes;
}
```

**Confidence note:** `db.runSync`, `db.getFirstSync`, `db.getAllSync` are the New Architecture sync methods in expo-sqlite SDK 14+ (bundled with Expo SDK 53+). Verify exact method names against installed `expo-sqlite` version before building.

---

## 3. Background Timer — useBackgroundTimer Hook (Foreground) + No expo-background-fetch

### Recommended: `useBackgroundTimer` hook using `setInterval` for foreground; skip expo-background-fetch for this use case

**Confidence:** MEDIUM — expo-background-fetch constraints from training data; verify minimum interval in Expo SDK 54 docs.

**Why not expo-background-fetch:**
- `expo-background-fetch` minimum interval on iOS is 15 minutes (OS-enforced). It cannot run every 60 seconds.
- On Android, background execution is restricted by Doze mode and battery optimisation. A 60-second polling loop is not reliably achievable from background tasks in Managed Workflow.
- The 5-minute timeout is a UX concept ("promote to stack after 5 minutes"), not a hard banking requirement. Missing one cycle while the app is backgrounded is acceptable — the promotion happens when the user next opens the app.

**Recommended approach:**

```
1. useBackgroundTimer hook: setInterval every 60s while app is in foreground
2. AppState listener: run the promotion check immediately when app returns to foreground
3. On app launch: run promotion check once during initDatabase() or in App.tsx after DB init
```

```typescript
// src/hooks/useBackgroundTimer.ts
import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { promoteStaleProcessing } from '../db/queries';
import { useTransactionStore } from '../store/transactionStore';

const FIVE_MINUTES_MS = 5 * 60 * 1000;
const POLL_INTERVAL_MS = 60 * 1000;

export function useBackgroundTimer() {
  const refresh = useTransactionStore((s) => s.refreshStackCount);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function runCheck() {
    const cutoff = Date.now() - FIVE_MINUTES_MS;
    const changed = promoteStaleProcessing(cutoff);
    if (changed > 0) refresh();
  }

  useEffect(() => {
    runCheck(); // immediate on mount
    timerRef.current = setInterval(runCheck, POLL_INTERVAL_MS);

    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') runCheck();
    });

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      sub.remove();
    };
  }, []);
}
```

**Where to mount:** Call `useBackgroundTimer()` once inside `MainTabs.tsx` or a layout wrapper that mounts only when `isAuthenticated`. Do not call it in individual screens — one interval per app session.

**Pitfall:** Calling `useBackgroundTimer` in `GardenScreen` or `StackScreen` causes multiple overlapping intervals when tabs are navigated. Mount it exactly once above the tab navigator.

---

## 4. UPI Deep Link Result Handling

### Recommended: expo-linking + `Linking.addEventListener` + `AppState` guard

**Confidence:** MEDIUM-LOW — UPI deep link callback reliability on Android is device/app-specific. Physical device testing required. Pattern is correct but outcome depends on UPI app implementation.

**The core challenge:** When the UPI app completes, it may:
- Return to the calling app via the `upi://` callback URL with query params (`txnStatus`, `txnRef`, `responseCode`)
- Return without any URL (user pressed back)
- Not return at all (app crashes or user clears the UPI app)

**Recommended flow:**

```typescript
// src/services/upiService.ts

export async function initiateUpiPayment(params: UpiPaymentParams): Promise<UpiResult> {
  // Step 1: Insert to SQLite with status='processing' BEFORE firing intent
  const txId = insertTransaction({ ...params, status: 'processing', in_stack: 0 });

  // Step 2: Build the UPI URI
  const uri = buildUpiUri(params); // upi://pay?pa=...&pn=...&am=...&tn=...&cu=INR

  // Step 3: Register callback listener BEFORE opening URL
  return new Promise((resolve) => {
    let resolved = false;

    const listener = Linking.addEventListener('url', ({ url }) => {
      if (resolved) return;
      resolved = true;
      listener.remove();
      const result = parseUpiCallback(url);
      updateTransactionStatus(txId, result.status);
      resolve(result);
    });

    // Step 4: Fire the intent
    Linking.openURL(uri).catch(() => {
      if (!resolved) {
        resolved = true;
        listener.remove();
        // Intent failed to open — UPI app not installed or URI malformed
        updateTransactionStatus(txId, 'failed');
        resolve({ status: 'failed', txId });
      }
    });

    // Step 5: AppState fallback — if app resumes without a URL event
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !resolved) {
        // Delay slightly to allow URL event to arrive first
        setTimeout(() => {
          if (!resolved) {
            resolved = true;
            listener.remove();
            appStateSub.remove();
            // No callback received — treat as processing, let 5-min timer handle it
            resolve({ status: 'processing', txId });
          }
        }, 500);
      }
    });
  });
}
```

**UPI response code mapping (from PRODUCT.md §9):**
```typescript
function parseUpiCallback(url: string): UpiResult {
  const params = new URLSearchParams(new URL(url).search);
  const code = params.get('txnStatus') ?? params.get('Status') ?? null;
  // responseCode '00' = success, 'ZM'/'Z9' = failed, 'BT'/'U09'/null = processing
  if (code === '00' || code?.toUpperCase() === 'SUCCESS') return { status: 'success' };
  if (code === 'ZM' || code === 'Z9' || code?.toUpperCase() === 'FAILURE') return { status: 'failed' };
  return { status: 'processing' };
}
```

**Known UPI callback limitations on Android:**
- BHIM, PhonePe, Google Pay return callback URLs reliably on most devices.
- Paytm occasionally clears the task stack instead of returning via intent.
- The `Linking.addEventListener` approach works when the calling app has `singleTask` or `singleTop` launch mode. Expo Managed Workflow sets this by default.
- Some Android OEMs (Xiaomi, Oppo) kill background apps aggressively — if the calling app is killed while the UPI app is open, no callback arrives. The 5-minute timer is the safety net for this case.
- **Testing mandate:** Physical Android device required. Do not test UPI callbacks on emulator.

**iOS note:** UPI deep links (`upi://`) do not work on iOS — no UPI apps support the scheme on iOS. UPI is Android-only in practice. If iOS support is required, the Pay screen should show a "UPI not supported on iOS" message.

---

## 5. Notification Scheduling — expo-notifications

### Recommended: `notificationService.ts` with `scheduleNotificationAsync` using `CalendarTrigger`

**Confidence:** HIGH — expo-notifications scheduling API is stable and well-documented. Pattern below matches Expo SDK 53/54 API.

**Three notification types and their triggers:**

```typescript
// src/services/notificationService.ts
import * as Notifications from 'expo-notifications';

// EOD Cash Reminder — daily at user-set time
export async function scheduleCashReminder(hour: number, minute: number) {
  await Notifications.cancelScheduledNotificationAsync('cash-reminder').catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: 'cash-reminder',
    content: {
      title: 'Log your cash spending',
      body: 'Did you pay cash today? Keep your Garden accurate.',
      data: { deepLink: 'fwc://cash-entry' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

// EOD Stack Reminder — daily at fixed time, only if stackCount > 0
export async function scheduleStackReminder(hour: number, minute: number, stackCount: number) {
  await Notifications.cancelScheduledNotificationAsync('stack-reminder').catch(() => {});
  if (stackCount === 0) return; // don't schedule if nothing in stack
  await Notifications.scheduleNotificationAsync({
    identifier: 'stack-reminder',
    content: {
      title: 'Payments waiting in The Stack',
      body: `${stackCount} payment${stackCount > 1 ? 's' : ''} need your attention.`,
      data: { deepLink: 'fwc://stack' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

// Weekly Bloom — every Sunday at user-set time
export async function scheduleWeeklyBloom(hour: number, minute: number) {
  await Notifications.cancelScheduledNotificationAsync('weekly-bloom').catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: 'weekly-bloom',
    content: {
      title: 'Your weekly bloom is ready',
      body: 'See how your spending shaped up this week.',
      data: { deepLink: 'fwc://growth' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 1, // Sunday (Expo: 1=Sunday, 2=Monday, ..., 7=Saturday)
      hour,
      minute,
    },
  });
}
```

**Permission handling:** Request notification permissions during onboarding (not at first launch). Store the result; if denied, disable reminder toggles in Sanctuary with an explanation.

**Deep link handling from notification tap:** Register a `Notifications.addNotificationResponseReceivedListener` in `App.tsx`. Parse `data.deepLink` and navigate using a navigation ref. The navigation ref pattern is needed because the listener is outside the React tree.

```typescript
// App.tsx
const navigationRef = createNavigationContainerRef();

Notifications.addNotificationResponseReceivedListener((response) => {
  const deepLink = response.notification.request.content.data?.deepLink;
  if (deepLink && navigationRef.isReady()) {
    // Map deepLink string to navigation call
    if (deepLink === 'fwc://cash-entry') navigationRef.navigate('CashEntry');
    if (deepLink === 'fwc://stack') navigationRef.navigate('Stack');
    if (deepLink === 'fwc://growth') navigationRef.navigate('Growth');
  }
});
```

**Reschedule on settings change:** Sanctuary screen calls `scheduleCashReminder` / `scheduleStackReminder` / `scheduleWeeklyBloom` immediately when the user changes a time or toggles a reminder. Cancel the existing identifier first (done in the functions above with the named identifier pattern).

---

## 6. Data Export (CSV) Flow

### Recommended: Generate in-memory string → write to `FileSystem.cacheDirectory` → share via `expo-sharing`

**Confidence:** HIGH — this is the standard Expo Managed Workflow export pattern. expo-file-system + expo-sharing is the only viable approach without native modules.

**Why not in-memory string direct to share:** `expo-sharing` requires a file URI, not a raw string. You must write to disk first.

**Why cache directory, not document directory:** The export is ephemeral — the user downloads it via the share sheet and the temp file can be cleaned up. `cacheDirectory` is appropriate. Using `documentDirectory` would leave stale export files accumulating.

```typescript
// src/services/exportService.ts
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getAllTransactions } from '../db/queries';

export async function exportTransactionsAsCSV(month?: string): Promise<void> {
  const transactions = getAllTransactions(month); // sync SQLite read

  const header = 'Date,Type,Amount,Category,UPI ID,Status,Note\n';
  const rows = transactions
    .map((tx) =>
      [
        tx.created_at,
        tx.entry_type,
        tx.amount.toFixed(2),
        tx.category,
        tx.upi_id ?? '',
        tx.status,
        (tx.note ?? '').replace(/,/g, ';'), // escape commas in notes
      ].join(',')
    )
    .join('\n');

  const csv = header + rows;
  const filename = month
    ? `fwc-export-${month}.csv`
    : `fwc-export-all.csv`;
  const uri = `${FileSystem.cacheDirectory}${filename}`;

  await FileSystem.writeAsStringAsync(uri, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) throw new Error('Sharing not available on this device');

  await Sharing.shareAsync(uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Export Transactions',
    UTI: 'public.comma-separated-values-text', // iOS
  });
}
```

**Pitfall:** Large transaction histories (10K+ rows) will cause a momentary UI freeze because `getAllTransactions` is synchronous. For v1 this is acceptable. If needed later, wrap in `InteractionManager.runAfterInteractions`.

---

## 7. Component Boundaries

### Shared Components vs Inline — Decision Rules

**Rule:** Extract to a shared component when:
- Used in 2 or more screens, OR
- Has non-trivial internal state or layout logic that would clutter a screen, OR
- Maps to a distinct visual design token combination (e.g. a card with specific shadow and radius)

**Rule:** Keep inline when:
- Used in exactly one screen, OR
- It is a one-liner `View` + `Text` with no logic

### Component Boundary Map

| Component | Location | Used By | Why Shared |
|-----------|----------|---------|------------|
| `PinDots` | `src/components/PinDots.tsx` | PinSetupScreen, PinUnlockScreen | Used in 2 screens; non-trivial dot state |
| `CategoryChip` | `src/components/ui/CategoryChip.tsx` | PayBridgeScreen, CashEntryScreen, TransactionDetailScreen | Used in 3 screens; carries color+label logic |
| `BloomRow` | `src/components/BloomRow.tsx` | GardenScreen (recent), HistoryScreen (list) | Used in 2 screens; complex row layout |
| `StackCard` | `src/components/StackCard.tsx` | StackScreen only | Non-trivial swipe gesture + animation logic |
| `BubbleChart` | `src/components/BubbleChart.tsx` | GrowthScreen only | Complex layout algorithm — isolate for testability |
| `Card` | `src/components/ui/Card.tsx` | GardenScreen, PayBridgeScreen, SanctuaryScreen, GrowthScreen | Generic container, used everywhere |
| `PillButton` | `src/components/ui/PillButton.tsx` | PayBridgeScreen, StackScreen, StatusScreen | Primary CTA button; consistent styling |
| `StatusDot` | `src/components/ui/StatusDot.tsx` | BloomRow, TransactionDetailScreen | Colour-coded status indicator |
| `Toggle` | `src/components/ui/Toggle.tsx` | SanctuaryScreen | Reminder + dark mode toggles (3 instances) |

**Inline (do not extract):**
- Section headers within a single screen (e.g. "This Month" label in GardenScreen)
- Empty state illustrations — each screen has a unique SVG; no shared logic
- Loading skeletons — Shimmer components are screen-specific layout shadows
- UPI app grid buttons in PayBridgeScreen — only used there; extracting adds indirection without reuse

**`PinDots` interface note:** `PinDots` should accept `count` (total dots, always 6) and `filled` (number filled). It must be purely presentational — no touch handling. The PIN entry logic (keypad, backspace, confirm step) lives in the screen, not in this component.

---

## 8. Data Flow Summary

```
SQLite (source of truth)
  │
  ├── queries.ts (parameterised read/write functions)
  │     │
  │     ├── transactionStore.ts (aggregates: gardenTotal, stackCount, recentBlooms)
  │     │     └── hooks (useGardenTotal, useStackCount) read store → UI
  │     │
  │     ├── upiService.ts (writes before intent, reads callback result)
  │     │
  │     └── exportService.ts (bulk read for CSV)
  │
  ├── authStore.ts (PIN check via expo-secure-store, not SQLite)
  │     └── RootNavigator reads → swaps AuthStack / MainTabs
  │
  └── settingsStore.ts (reminder prefs, dark mode — read/written by SanctuaryScreen)
        └── notificationService.ts reads time prefs → scheduleNotificationAsync
```

**Full-list screens (History, Growth) query SQLite directly via `queries.ts` — they do not go through Zustand** because their data sets are large and paginated. Zustand stores only cache the small aggregates needed for tab badges and the Garden home view.

---

## 9. Suggested Build Order (Dependency-Driven)

Dependencies flow upward. Build lower layers before the screens that depend on them.

| Week | Deliverable | Prerequisite |
|------|-------------|--------------|
| 2 (Auth) | `src/utils/` (formatCurrency, formatDate, uuid, upiValidator) | Nothing — pure functions |
| 2 (Auth) | `src/db/queries.ts` | DB layer (done) |
| 2 (Auth) | `src/navigation/` (types.ts, RootNavigator, AuthStack, MainTabs stubs) | authStore (done) |
| 2 (Auth) | `src/components/ui/` (Card, PillButton, Toggle) | constants (done) |
| 2 (Auth) | `src/components/PinDots.tsx` | constants (done) |
| 2 (Auth) | Auth screens (Onboarding, PinSetup, PinUnlock) | navigation, PinDots, authStore |
| 3–4 (Pay) | `src/services/upiService.ts` | queries.ts, upiValidator.ts |
| 3–4 (Pay) | `src/components/ui/CategoryChip.tsx` | constants |
| 3–4 (Pay) | PayBridgeScreen, CashEntryScreen | upiService, CategoryChip, queries.ts |
| 3–4 (Pay) | StatusScreen | transactionStore |
| 5–6 (Core) | `src/components/BloomRow.tsx`, `StatusDot.tsx` | constants |
| 5–6 (Core) | GardenScreen, HistoryScreen | BloomRow, queries.ts, transactionStore |
| 5–6 (Core) | TransactionDetailScreen | CategoryChip, StatusDot, queries.ts |
| 5–6 (Core) | `src/components/StackCard.tsx` | constants |
| 5–6 (Core) | StackScreen | StackCard, queries.ts, transactionStore |
| 7 (BG+Notif) | `src/hooks/useBackgroundTimer.ts` | queries.ts, AppState |
| 7 (BG+Notif) | `src/services/notificationService.ts` | expo-notifications |
| 7 (BG+Notif) | Mount useBackgroundTimer in MainTabs | useBackgroundTimer |
| 8–9 (Insights) | `src/store/settingsStore.ts` | zustand (done) |
| 8–9 (Insights) | `src/services/exportService.ts` | queries.ts, expo-file-system, expo-sharing |
| 8–9 (Insights) | `src/components/BubbleChart.tsx` | constants |
| 8–9 (Insights) | GrowthScreen | BubbleChart, exportService, queries.ts |
| 8–9 (Insights) | SanctuaryScreen | settingsStore, notificationService, Toggle |

**Critical path:** `src/db/queries.ts` is the highest-leverage file to build first in Week 2. Almost every subsequent piece depends on it. Build and verify all CRUD operations before building any screen.

---

## 10. Anti-Patterns to Avoid

### Anti-Pattern 1: SQL in Screen Components
**What goes wrong:** Screen components call `getDb().runSync(...)` directly.
**Why bad:** Tight coupling makes screens untestable; SQL scattered across the codebase.
**Instead:** All SQL lives in `src/db/queries.ts`; screens call store actions or hooks.

### Anti-Pattern 2: Navigation calls after auth state change
**What goes wrong:** `PinUnlockScreen` calls `navigation.navigate('MainTabs')` after successful PIN.
**Why bad:** Leaves a ghost AuthStack in history; back button returns to PinUnlock from the main app.
**Instead:** Call `authStore.setAuthenticated(true)` only. `RootNavigator` handles the swap.

### Anti-Pattern 3: Multiple `useBackgroundTimer` instances
**What goes wrong:** Each tab screen that cares about The Stack calls `useBackgroundTimer`.
**Why bad:** Overlapping `setInterval` calls create race conditions on the SQLite update.
**Instead:** Mount once in `MainTabs.tsx`.

### Anti-Pattern 4: Storing PIN in SQLite or AsyncStorage
**What goes wrong:** PIN stored outside `expo-secure-store`.
**Why bad:** SQLite is readable by backup tools; AsyncStorage is plaintext. Security failure.
**Instead:** PIN exclusively in `expo-secure-store`. Hash the PIN (SHA-256 minimum) before storing — never store raw PIN.

### Anti-Pattern 5: Firing UPI intent before SQLite write
**What goes wrong:** UPI intent fires, app crashes, no transaction record exists.
**Why bad:** User paid but has no record. Trust-breaking data loss.
**Instead:** Save-before-fire rule: `insertTransaction` → `Linking.openURL`. Never reversed.

### Anti-Pattern 6: Polling `expo-background-fetch` for 60s interval
**What goes wrong:** Developer sets `minimumInterval: 60` in BackgroundFetch config.
**Why bad:** iOS ignores intervals under 15 minutes. The task silently never runs at expected frequency.
**Instead:** Use `setInterval` + `AppState` in `useBackgroundTimer` (foreground-only approach).

---

## Sources

- React Navigation v7 auth flow — training data (HIGH confidence: pattern unchanged since v5; conditional navigator swap is the official recommendation)
- expo-sqlite New Architecture sync API (`runSync`, `getFirstSync`) — training data for SDK 53/54 (MEDIUM confidence: verify method names against installed package)
- expo-background-fetch minimum interval (iOS 15 min OS-enforced) — training data (MEDIUM confidence: verify in Expo SDK 54 changelog)
- UPI deep link callback pattern — training data + domain knowledge (MEDIUM-LOW confidence: physical device testing required)
- expo-notifications `DAILY` and `WEEKLY` trigger types — training data for SDK 53/54 (HIGH confidence: API stable)
- expo-file-system + expo-sharing export pattern — training data (HIGH confidence: standard Expo pattern)
- Component boundary rules — derived from project PRODUCT.md + STRUCTURE.md analysis

---

*Architecture research: 2026-04-12*
