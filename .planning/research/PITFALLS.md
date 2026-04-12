# Domain Pitfalls

**Project:** Financial Wellness Companion
**Domain:** React Native UPI payment + expense tracker
**Stack:** React Native 0.81.5, Expo SDK 54 Managed Workflow, New Architecture enabled
**Researched:** 2026-04-12
**Confidence note:** WebSearch and WebFetch unavailable for this session. All findings are from training knowledge (cutoff August 2025) cross-referenced against project files. Confidence levels assigned per evidence quality. Validate HIGH-impact items against official docs before implementation.

---

## Critical Pitfalls

Mistakes that cause rewrites, data loss, or Play Store rejection.

---

### Pitfall 1: UPI Result Callback Is Unreliable — Treat It as Advisory Only

**Confidence:** HIGH (well-documented Android deep-link behaviour)

**What goes wrong:** Firing a `upi://pay` intent via `Linking.openURL()` or `expo-linking` and then waiting for a reliable "success/failure" callback from the UPI app is a false expectation. Android's intent mechanism does not guarantee that the originating app receives a structured result. UPI apps (GPay, PhonePe, Paytm) use `startActivityForResult` internally but they return control to your app via back-navigation, not via a structured callback with a result code that `expo-linking` exposes. The `intentResult` (if any) surfaces as a URL returned in `Linking.addEventListener('url', ...)` only if the UPI app explicitly fires a callback deep link back — which is inconsistent across apps and Android versions.

**Why it happens:** UPI deep linking is specified by NPCI but individual apps implement the response callback inconsistently. GPay typically returns a `tez://upi/response?Status=SUCCESS&txnRef=...` URL. PhonePe may return a similar callback. Paytm may not. The response URL format is not guaranteed. On Android 11+ with package visibility restrictions (`queries` in AndroidManifest), even detecting whether the UPI app is installed requires explicit package declarations.

**Consequences:**
- If the app waits for a callback before writing to SQLite, a crash mid-payment = data loss
- Treating the callback as authoritative = silent failures (user paid, app shows nothing)
- Treating no-callback as failure = false negatives (user paid, app marks as failed)

**Prevention:**
- Implement the "save-before-fire" rule already documented in PROJECT.md: write `status='processing'` to SQLite BEFORE `Linking.openURL()`. This is the correct pattern.
- After returning from the UPI app (detect via `AppState` change from `background` to `active`), attempt to parse the incoming URL from `Linking.getInitialURL()` or the `url` event listener.
- Treat the callback URL as a hint, not a guarantee. If no callback arrives within 5 minutes, the 5-minute timer already planned promotes the record to `in_stack=1` — this is the correct fallback.
- Never mark a transaction `status='success'` solely on the basis of the deep link callback. Require explicit user confirmation (the "Payment Recorded" flow) or the callback URL AND a user tap.
- Add `upi_response_code` and `tx_ref_id` columns (already in schema) to store whatever callback data arrives.

**Detection warning signs:**
- QA sees some UPI apps "work" and others don't → expected; treat as the norm
- Emulator testing shows nothing → correct; emulators cannot handle UPI intents (no UPI apps installed)

**EAS / Play Store note:** The `android.intentFilters` in `app.json` must declare the UPI response scheme (e.g., `tez`, `phonepe`, `paytm`) if you want to receive callbacks. Omitting these means the callback URL silently goes nowhere. Declaring them requires passing Play Store review for payment intent handling.

---

### Pitfall 2: expo-barcode-scanner Is Deprecated and Must Be Replaced Before SDK 55

**Confidence:** HIGH (confirmed in CONCERNS.md)

**What goes wrong:** `expo-barcode-scanner` v13 is in `package.json`. It was deprecated in Expo SDK 51. It is not guaranteed to work with SDK 54 and will almost certainly be removed in SDK 55 or 56. If QR scan is implemented using `expo-barcode-scanner`, the first SDK upgrade post-launch breaks QR functionality entirely.

**Prevention:** Replace immediately with `expo-camera`'s `CameraView` component and `onBarcodeScanned` prop. `expo-camera` is already a dependency. The API difference is minimal:
- Old: `<BarCodeScanner onBarCodeScanned={handler} />`
- New: `<CameraView facing="back" onBarcodeScanned={handler} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} />`

**Do not implement any QR scan code against `expo-barcode-scanner`.** Build directly against `expo-camera` from the start.

---

### Pitfall 3: expo-sqlite WAL Mode + No Migration Runner = Post-Launch Schema Lock

**Confidence:** HIGH (architecture analysis of existing code in CONCERNS.md)

**What goes wrong:** `initDatabase()` uses `CREATE TABLE IF NOT EXISTS` unconditionally. This is safe for a fresh install but provides no mechanism to ALTER tables or add new columns on existing installations. WAL mode is enabled (correct for concurrent read performance) but WAL introduces its own pitfall: the WAL file (`-wal` suffix) must be cleanly checkpointed on close, otherwise reopening the database after an app crash may replay stale writes.

**Specific issues:**

**a) No versioned migration runner.** When post-launch features require schema changes (e.g., adding a `merchant` column, a `budget` table, or a `recurring` flag), there is no upgrade path. Users upgrading from v1.0 to v1.1 will not receive new columns — their existing database silently stays on the old schema. Any code referencing the new column will fail at runtime with a SQLite column-not-found error.

**b) `schema_version` table has no uniqueness constraint.** If `initDatabase()` is called more than once (race condition, hot reload, or future refactor), duplicate version rows accumulate. `getFirstAsync` still returns one row, but the table is inconsistent. Fix: add `PRIMARY KEY` to the `version` column.

**c) WAL checkpoint on unclean close.** If the app is force-killed while a WAL write is in progress, SQLite's auto-recovery handles the WAL replay correctly on next open — this is a WAL feature, not a bug. However, if the database file is copied (for backup/export) while WAL is active, the copy may be in an inconsistent state unless the WAL file is copied simultaneously.

**Prevention:**
- Before v1 launch, implement a versioned migration runner that reads `schema_version`, compares against `TARGET_VERSION`, and applies pending migrations in sequence using `runAsync` inside a transaction.
- Pattern: `IF schema_version < 2: ALTER TABLE transactions ADD COLUMN merchant TEXT;`
- Add `PRIMARY KEY` constraint to `schema_version.version` immediately.
- For export, run `PRAGMA wal_checkpoint(FULL)` before copying the database file.

**Detection warning signs:**
- "Column not found" errors on devices upgrading from an older build
- Multiple rows in `schema_version` during development hot-reload cycles

---

### Pitfall 4: EAS Build Signing — Keystore Loss = Permanent Play Store Lock

**Confidence:** HIGH (standard Android signing constraint)

**What goes wrong:** EAS Build generates an Android keystore on first build. If this keystore is lost (EAS account deleted, credentials not backed up), the app can never be updated on Play Store. Google does not allow re-signing with a different keystore for an existing app package.

**Prevention:**
- After the first EAS Build for Android, immediately run `eas credentials` and download the keystore JSON.
- Store it in a password manager or encrypted backup, separate from the EAS account.
- For iOS, the provisioning profile and distribution certificate are managed by Apple and can be regenerated — less catastrophic, but still painful.
- Use `eas credentials --platform android` to verify what is stored before each production build cycle.

---

### Pitfall 5: Android 13+ Exact Alarm Permission for Scheduled Notifications

**Confidence:** HIGH (Android 13 API change, affects all React Native apps targeting API 33+)

**What goes wrong:** On Android 13+ (API 33+), scheduling exact alarms (required for notifications at a precise user-set time, e.g., "remind me at 9:00 PM") requires the `SCHEDULE_EXACT_ALARM` or `USE_EXACT_ALARM` permission. Without it, `expo-notifications` will schedule the alarm but it will be silently ignored by the OS or fired at an imprecise time window (up to 15 minutes off).

**Why it happens:** Android 13 restricted exact alarms to conserve battery. Apps must either request `SCHEDULE_EXACT_ALARM` (which the user can revoke in Settings) or use inexact alarms (acceptable for non-time-critical reminders).

**Consequences:**
- EOD Cash Reminder fires at 9:14 PM instead of 9:00 PM — acceptable for reminders
- OR fires randomly during a maintenance window — bad UX
- OR does not fire at all if `SCHEDULE_EXACT_ALARM` is denied

**Prevention:**
- In `app.json` plugins section, add `expo-notifications` with `android.permissions` including `SCHEDULE_EXACT_ALARM`.
- At runtime, check `Notifications.getPermissionsAsync()` before scheduling. On Android 13+, also check `expo-notifications`'s alarm permission API.
- Use `Notifications.scheduleNotificationAsync` with `repeats: true` for daily reminders — this uses `setRepeating` internally which may use inexact alarms. For user-set times, prefer exact scheduling with graceful fallback.
- Accept ±15 minute variance for reminder notifications and communicate this in UX copy ("around 9 PM") rather than "exactly 9:00 PM."

---

### Pitfall 6: Android 13+ Notification Permission (POST_NOTIFICATIONS)

**Confidence:** HIGH (Android 13 breaking change)

**What goes wrong:** Android 13 introduced the `POST_NOTIFICATIONS` runtime permission. Apps targeting API 33+ must request this permission at runtime before displaying any notification. `expo-notifications` handles this via `requestPermissionsAsync()`, but if the permission request is skipped or the user denies it, all scheduled notifications silently fail — no error is thrown.

**Prevention:**
- Call `Notifications.requestPermissionsAsync()` during onboarding (the reminder time picker step), not lazily when a notification is first scheduled.
- If permission is denied, disable all notification toggles in the Sanctuary screen and show an inline explanation with a deep link to OS Settings.
- Do not assume the permission was granted on a previous session — check on each app launch.

---

## Moderate Pitfalls

---

### Pitfall 7: expo-local-authentication — iOS FaceID Entitlement Missing = Crash

**Confidence:** HIGH (Expo managed workflow known requirement)

**What goes wrong:** On iOS, using Face ID requires the `NSFaceIDUsageDescription` key in `Info.plist`. In Expo Managed Workflow, this is added via the `expo-local-authentication` config plugin in `app.json`. If the plugin is not correctly configured or the description string is missing, the app will crash on iOS when attempting Face ID authentication with a `LAErrorBiometryNotAvailable` error or, worse, silently fall through without error, leaving users unable to authenticate.

**Prevention:**
- In `app.json`, ensure `expo-local-authentication` is listed in the `plugins` array with the `faceIDPermission` string:
  ```json
  ["expo-local-authentication", { "faceIDPermission": "Use Face ID to unlock the app" }]
  ```
- Verify the `NSFaceIDUsageDescription` key is present in the generated `Info.plist` after EAS build by inspecting the build artifact.
- The `TouchID` usage description (`NSFaceIDUsageDescription` covers both on modern iOS, but the plugin handles this).

**Fallback behaviour gotcha:** `expo-local-authentication`'s `authenticateAsync` returns `{ success: false, error: 'user_cancel' }` when the user cancels biometric. It returns `{ success: false, error: 'not_enrolled' }` when no biometric is set up. These must be handled separately — treating all non-success as "biometric failed, force PIN" is correct, but logging must distinguish between "user cancelled" (retry allowed) and "not enrolled" (biometric toggle should be disabled).

---

### Pitfall 8: react-native-reanimated v4 + Gesture Handler — New Architecture Compatibility

**Confidence:** MEDIUM (v4 was in active development at training cutoff; verify current status)

**What goes wrong:** Reanimated v4 is a near-complete rewrite. It ships with native New Architecture support (JSI-based, no bridge), which is correct for this project. However, `react-native-gesture-handler` has its own New Architecture (Fabric) compatibility path that must match. If `react-native-gesture-handler` is on a version that uses the legacy bridge for gesture events, and Reanimated v4 expects Fabric-native gesture data, swipe gestures will silently do nothing or throw runtime errors.

**Specific risks for this project:**
- `StackCard.tsx` swipe gestures (left to resolve, right to dismiss) use `PanGestureHandler` or `Gesture.Pan()` from gesture-handler. If the gesture handler version is mismatched, the pan gesture fires but the Reanimated worklet that animates the card position receives incorrect values or is never called.
- The `useSharedValue` + `useAnimatedStyle` pattern (Reanimated v3 API) may have changed in v4. Verify the API is backward-compatible before implementing swipe cards.

**Prevention:**
- Check `package.json` for the exact versions of both libraries and cross-reference against Reanimated's official compatibility matrix.
- Use `Gesture.Pan()` from gesture-handler v2+ with `useAnimatedStyle` — this is the RNGH + Reanimated "worklet gesture" pattern and is confirmed New Architecture compatible.
- Wrap the gesture handler root correctly: `GestureHandlerRootView` must wrap the entire navigator, not individual screens.
- Test swipe gestures on a physical device with New Architecture enabled — the emulator may not reproduce Fabric renderer behaviour accurately.

**Detection warning signs:**
- Gesture fires (console.log in handler) but animation does not start
- `useAnimatedStyle` values do not update during gesture on New Architecture

---

### Pitfall 9: authStore biometricEnabled Is Ephemeral — Biometric Silently Skipped on Restart

**Confidence:** HIGH (confirmed in CONCERNS.md analysis)

**What goes wrong:** `authStore.biometricEnabled` is a Zustand in-memory boolean defaulting to `false`. On every app restart, it resets to `false`. If `PinUnlockScreen` reads this flag to decide whether to auto-prompt Face ID/fingerprint, biometric unlock will never trigger after a restart — the user always sees the PIN entry screen with no biometric prompt.

**Prevention:**
- Never read `authStore.biometricEnabled` for the unlock decision. On `PinUnlockScreen` mount, read from `expo-secure-store` directly (or via `pinService.ts`).
- Alternatively, hydrate the setting into a persisted `settingsStore` using `expo-secure-store` as the backing store on app startup, before rendering `RootNavigator`.
- The `authStore` should only hold the session-level `isAuthenticated` boolean. All preferences (biometric enabled, PIN hash) live in secure storage.

---

### Pitfall 10: getDb() Throws Before initDatabase() Completes — White Screen on Cold Start

**Confidence:** HIGH (confirmed in CONCERNS.md analysis)

**What goes wrong:** `getDb()` throws synchronously if `initDatabase()` has not completed. React renders are triggered immediately by navigation. If any Zustand store subscriber calls a query function during the first render cycle (before the `useEffect` in `App.tsx` that calls `initDatabase()` resolves), the app crashes with an unhandled synchronous throw, producing a white screen.

**Prevention:**
- Gate the entire `RootNavigator` render behind a `dbReady` boolean state in `App.tsx`:
  ```typescript
  const [dbReady, setDbReady] = useState(false);
  useEffect(() => { initDatabase().then(() => setDbReady(true)); }, []);
  if (!dbReady) return <SplashScreen />;
  return <RootNavigator />;
  ```
- Do not call any store refresh methods (`refreshGardenTotal`, etc.) until `dbReady` is true.
- This is also the correct place to hydrate biometric preference from SecureStore before rendering the auth gate.

---

### Pitfall 11: Dark Mode — userInterfaceStyle Hardcoded to "light" + System Theme Ignored

**Confidence:** HIGH (confirmed in CONCERNS.md, current app.json state)

**What goes wrong:** `app.json` has `"userInterfaceStyle": "light"`. This tells iOS and Android to lock the app to light mode at the OS level. When dark mode is later implemented via the `settingsStore.darkMode` flag, there will be a conflict: the OS ignores the system theme (because `userInterfaceStyle: "light"` overrides it), but the app's in-app toggle works independently.

**Specific gotchas:**
- On iOS, `Appearance.getColorScheme()` returns `'light'` regardless of OS setting when `userInterfaceStyle` is forced to `"light"`. This means any code that reads the system color scheme to initialise the dark mode default will always see `'light'`.
- On Android, the `useColorScheme()` hook returns `null` or `'light'` when the app forces light mode, making it impossible to detect the OS preference for a "follow system" toggle option.
- React Native New Architecture: the `Appearance` API is synchronous and fires correctly on New Architecture, but there have been reports of `useColorScheme()` returning stale values across navigation transitions on early New Architecture builds.

**Prevention:**
- Change `userInterfaceStyle` to `"automatic"` in `app.json` when implementing dark mode. This allows the OS to report the correct scheme.
- Use the `settingsStore.darkMode` flag as the source of truth for theming, not `useColorScheme()`. Initialise it from the user's saved preference on startup. `useColorScheme()` is only useful for the "follow system" option if you implement it.
- Apply the theme via a React context wrapping `RootNavigator`, not via individual component `useColorScheme()` calls.

---

### Pitfall 12: expo-secure-store Keychain Access Levels — Biometric-Only Keys Lock Out Users

**Confidence:** MEDIUM (training knowledge; verify against current expo-secure-store docs)

**What goes wrong:** `expo-secure-store` supports multiple keychain access levels via `SecureStoreOptions.keychainAccessible`. If PIN or biometric preference is stored with `WHEN_UNLOCKED_THIS_DEVICE_ONLY` (the most restrictive option), the data becomes inaccessible when the device is locked — which is exactly when the app needs to read it to show the lock screen. The result is that the PIN unlock screen cannot retrieve the stored PIN hash, authentication permanently fails, and the user is locked out of the app.

**iOS-specific:** If a key is stored with `keychainAccessGroup` or `requireAuthentication: true` in the options, iOS requires biometric authentication to READ the key, not just to unlock the app. If the user disables Face ID in iOS Settings after storing the PIN with this option, the key becomes permanently unreadable — the user loses all their data.

**Prevention:**
- Store the PIN hash with `SecureStore.WHEN_UNLOCKED` (accessible after first unlock, not requiring biometric to read).
- Do NOT use `requireAuthentication: true` for the PIN key. Biometric authentication should be handled by `expo-local-authentication` as a UX layer; the PIN itself must be readable by the app regardless.
- Use `requireAuthentication: true` only if storing something that should be explicitly gated behind biometric (e.g., a master encryption key for the database, which is not in scope for v1).
- Store biometric preference as a plain boolean with `AFTER_FIRST_UNLOCK` access level — it is not sensitive.

---

### Pitfall 13: Background Timer (setInterval) Is Throttled When App Is Backgrounded

**Confidence:** HIGH (well-documented React Native AppState behaviour, confirmed in CONCERNS.md)

**What goes wrong:** The 5-minute background timer that promotes stale `status='processing'` records to `in_stack=1` is planned to use `setInterval` in a `useEffect`. On iOS, JavaScript timers are heavily throttled or paused when the app enters the background. A 60-second interval may fire every 5–15 minutes, or not at all, when the app is backgrounded. On Android, the JS thread is also throttled but less aggressively.

**Consequence:** A user fires a UPI payment, puts the phone down, and comes back 10 minutes later. The 5-minute timer may not have fired, so the transaction remains `status='processing'` rather than appearing in The Stack — the user sees no action item and thinks the app is broken.

**Prevention:**
- Use `AppState.addEventListener('change', handler)` as the primary trigger. When the app transitions from `background` to `active`, run the stale promotion query immediately (no timer needed).
- Use `setInterval` as a secondary mechanism for when the app stays foregrounded (e.g., user keeps the app open while waiting).
- This pattern is already hinted in CONCERNS.md: "use `AppState` change events as a secondary trigger for accuracy." Invert the priority: AppState first, interval second.
- Do not use `expo-background-fetch` or `expo-task-manager` for this — background fetch is unreliable for sub-5-minute intervals and requires Play Store justification.

---

### Pitfall 14: UPI Intent on Emulator — Complete Dead End

**Confidence:** HIGH (UPI testing requirement, confirmed in PROJECT.md)

**What goes wrong:** Android emulators have no UPI payment apps installed. `Linking.openURL('upi://pay?...')` on an emulator throws an error or silently fails because no app can handle the intent. Development and testing of the entire Pay Bridge → UPI app → callback flow is impossible on an emulator.

**Consequences of ignoring this:**
- Developers test the UI but never test the actual UPI flow
- The `AppState` transition handler (background → active) is never exercised
- The callback URL parsing is never exercised
- Bugs in the "save-before-fire" sequence are never caught

**Prevention:**
- Maintain two code paths for development: a `__DEV__` mock that simulates a UPI callback after a 3-second delay, returning a fake success/failure URL.
- All real UPI testing requires a physical Android device with at least one UPI app installed.
- PROJECT.md already notes this: "Real-device UPI testing — Android physical device, all 6 UPI apps." Plan this as a dedicated testing sprint, not a last-minute check.

---

### Pitfall 15: Play Store UPI App Declaration — Package Visibility + Permissions Review

**Confidence:** MEDIUM (training knowledge; Play Store policies change frequently — verify before submission)

**What goes wrong:** Android 11+ requires apps to explicitly declare which packages they intend to query (the `<queries>` element in AndroidManifest). To check whether GPay, PhonePe, or Paytm is installed before showing the UPI app grid, the app must declare their package names. In Expo Managed Workflow, this is done via the `expo-linking` config or a custom `app.json` plugin — it cannot be done by directly editing AndroidManifest.

Additionally, Play Store's financial app policy may require the UPI app to declare its intent clearly in the store listing and may trigger a manual review if the app declares payment-related permissions or intents.

**Prevention:**
- Add the `intentFilters` and `queries` entries in `app.json` under `android.intentFilters` or via a custom config plugin.
- For each UPI app (GPay: `com.google.android.apps.nbu.paisa.user`, PhonePe: `com.phonepe.app`, Paytm: `net.one97.paytm`, etc.), add to the queries block.
- Test package detection on a physical device running Android 11+.
- Prepare a clear store listing description explaining UPI deep linking (no financial data is shared with the app; the app only launches UPI apps).

---

### Pitfall 16: expo-sqlite Concurrent Write From Background Timer + Foreground UI

**Confidence:** MEDIUM (SQLite WAL mode mitigates but does not eliminate)

**What goes wrong:** WAL mode allows concurrent reads but SQLite still serialises writes. If the background timer's `promoteStaleToStack` write and a user-initiated `insertTransaction` write happen simultaneously (race condition during the exact moment the user taps "Pay" while the timer fires), one write will block waiting for the lock. In practice this is milliseconds. However, if there is no timeout configured and the JS thread is busy, a write lock timeout can throw an unhandled SQLite error.

**Prevention:**
- Ensure all SQLite operations use `runAsync` with proper error handling (try/catch).
- The `promoteStaleToStack` query only writes to rows with `status='processing'` older than 5 minutes — it should not conflict with a concurrent insert of a new row. In practice this race is benign.
- The real risk is calling `refreshGardenTotal` (a read) while `insertTransaction` (a write) is in flight. WAL mode handles this correctly without blocking.
- Larger risk: calling two writes from separate `useEffect` hooks without sequencing. Chain writes explicitly: `await insertTransaction(...); await refreshGardenTotal();`

---

## Minor Pitfalls

---

### Pitfall 17: SQL Injection via String Interpolation in gardenTotalForMonth

**Confidence:** HIGH (confirmed in CONCERNS.md)

**What goes wrong:** `QUERIES.gardenTotalForMonth` in `schema.ts` interpolates `yearMonth` directly into the SQL string instead of using `?` binding. While `yearMonth` is derived from `new Date()` internally and not user-supplied, the pattern is dangerous to copy. Any developer who extends this query pattern with user-supplied input (e.g., a search query or a date filter from a UI picker) and follows the same style introduces SQL injection.

**Prevention:** Convert `gardenTotalForMonth` to use `?` parameterised binding. When `queries.ts` is created, enforce the rule that all SQL functions must use `?` placeholders — never template literals for WHERE clause values.

---

### Pitfall 18: Font Loading Race — App Renders Before Fonts Are Ready

**Confidence:** HIGH (common Expo useFonts pitfall)

**What goes wrong:** `useFonts` is asynchronous. If `App.tsx` renders `RootNavigator` before `fontsLoaded` is `true`, all text using Playfair Display, Nunito, or Space Mono will render in the system fallback font for a brief flash (or until the next render). On slow devices this flash is visible and looks broken.

**Prevention:**
- Gate the app render behind BOTH `fontsLoaded` AND `dbReady`:
  ```typescript
  if (!fontsLoaded || !dbReady) return <SplashScreen />;
  ```
- Use `expo-splash-screen` with `SplashScreen.preventAutoHideAsync()` and `SplashScreen.hideAsync()` after both conditions are met. This keeps the native splash screen visible until the app is truly ready, with no flash.

---

### Pitfall 19: History Screen SELECT * With No Pagination — Slow on Low-End Devices

**Confidence:** HIGH (confirmed in CONCERNS.md)

**What goes wrong:** History queries use `SELECT * FROM transactions ORDER BY created_at DESC` with no `LIMIT`. After 500+ transactions, the entire dataset is loaded into memory and passed to `FlatList`. On low-end Android devices (2GB RAM), this can cause frame drops during scroll and ANR (Application Not Responding) warnings.

**Prevention:**
- Implement keyset pagination from the start: `WHERE created_at < :cursor ORDER BY created_at DESC LIMIT 50`
- Use `FlatList`'s `onEndReached` to load the next page.
- Do not use offset-based pagination (`LIMIT 50 OFFSET 100`) — it degrades at scale because SQLite must scan all preceding rows.

---

### Pitfall 20: @expo-google-fonts Packages Not Installed — Font Loading Fails Silently

**Confidence:** HIGH (confirmed in CONCERNS.md)

**What goes wrong:** `@expo-google-fonts/nunito` and `@expo-google-fonts/space-mono` are not installed. The `assets/fonts/` directory does not exist. `useFonts` will fail silently or throw, and all text will render in system fonts. The design system breaks entirely on first run.

**Prevention:** Run before any other UI work:
```bash
npx expo install @expo-google-fonts/nunito @expo-google-fonts/space-mono
```
Add `assets/fonts/PlayfairDisplay-SemiBold.ttf` (and any other weights used) to the assets directory. Verify font keys in `useFonts` match the export names from the Google Fonts packages.

---

### Pitfall 21: GestureHandlerRootView Placement — Gestures Silently Fail

**Confidence:** HIGH (react-native-gesture-handler known requirement)

**What goes wrong:** `react-native-gesture-handler` requires `GestureHandlerRootView` to wrap the entire component tree. If it is placed inside a navigator (e.g., wrapping only `TheStackScreen`) rather than at the root of `App.tsx`, gesture handlers on screens rendered as children of the navigator will not receive gesture events — they silently fail with no error.

**Prevention:**
```typescript
// App.tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';
export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <RootNavigator />
    </GestureHandlerRootView>
  );
}
```
This must be the outermost wrapper, outside of any navigation container.

---

### Pitfall 22: expo-secure-store 2KB Value Size Limit

**Confidence:** MEDIUM (training knowledge; verify current SDK 54 limit)

**What goes wrong:** `expo-secure-store` has a per-key value size limit (historically 2KB). If any service attempts to store more than ~2048 bytes in a single key (e.g., serialising a settings object with many fields), `SecureStore.setItemAsync` throws.

**Prevention:** Store only atomic values in SecureStore: PIN hash (a fixed-length string), biometric preference (a boolean as `'1'`/`'0'`), and any other single-value settings. Do not serialise large objects into a single SecureStore entry. Use `expo-sqlite` for any data that exceeds a few hundred bytes.

---

## Phase-Specific Warnings

| Phase / Feature | Likely Pitfall | Mitigation |
|----------------|---------------|------------|
| Auth (PIN Setup) | PIN written to SQLite instead of SecureStore | Enforce `pinService.ts` wrapper before any PIN screen is built |
| Auth (Biometric) | `biometricEnabled` not persisted → silently skipped on restart | Hydrate from SecureStore on app mount, not from Zustand |
| Auth (iOS FaceID) | Missing `NSFaceIDUsageDescription` → crash | Add plugin config in `app.json` before first iOS build |
| Pay Bridge (UPI) | Callback treated as authoritative → silent failures | Save-before-fire, treat callback as hint only |
| Pay Bridge (QR) | Using deprecated `expo-barcode-scanner` | Replace with `expo-camera` before any QR code is written |
| Pay Bridge (Android 11+) | UPI app not detected due to package visibility | Declare `<queries>` packages in `app.json` config plugin |
| The Stack (swipe) | Gesture handler not wrapping root → gestures fail | `GestureHandlerRootView` at `App.tsx` root |
| The Stack (swipe) | Reanimated v4 / gesture-handler version mismatch | Verify compatibility matrix before implementing StackCard |
| History Screen | No pagination → slow on large datasets | Implement keyset pagination from the start |
| Notifications | Missing `POST_NOTIFICATIONS` runtime request → silent failure | Request during onboarding, check on each launch |
| Notifications | Exact alarm not permitted on Android 13+ | Add `SCHEDULE_EXACT_ALARM` to permissions, accept ±15min variance |
| Background Timer | `setInterval` throttled when backgrounded | `AppState` change as primary trigger, interval as secondary |
| Database (v1 → v2) | No migration runner → column-not-found errors on update | Implement versioned migration runner before launch |
| Dark Mode | `userInterfaceStyle: "light"` blocks OS theme detection | Change to `"automatic"` when dark mode is implemented |
| EAS Build | Keystore not backed up → permanent lock-out | Export and encrypt keystore immediately after first build |
| Fonts | Fonts not installed → design system broken from day 1 | Install Google Fonts packages before any UI work |

---

## Sources

All findings from training knowledge (model cutoff August 2025) cross-referenced against project files `CONCERNS.md` and `PROJECT.md`. No live web sources available in this session.

**HIGH confidence items** are based on stable Android/iOS/SQLite/Expo behaviours that have been consistent for multiple major versions and are unlikely to have changed.

**MEDIUM confidence items** should be verified against:
- Expo SDK 54 release notes: https://expo.dev/changelog
- react-native-reanimated v4 changelog: https://docs.swmansion.com/react-native-reanimated/
- expo-secure-store docs: https://docs.expo.dev/versions/v54.0.0/sdk/securestore/
- expo-local-authentication docs: https://docs.expo.dev/versions/v54.0.0/sdk/local-authentication/
- Play Store financial app policy: https://support.google.com/googleplay/android-developer/answer/9888076
