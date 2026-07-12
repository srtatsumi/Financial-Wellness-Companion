---
phase: 01-foundation-auth
reviewed: 2026-07-12T00:00:00Z
depth: standard
files_reviewed: 19
files_reviewed_list:
  - App.tsx
  - src/components/NumericKeypad.tsx
  - src/components/PillButton.tsx
  - src/components/PinDots.tsx
  - src/components/TimePickerDrum.tsx
  - src/navigation/AuthStack.tsx
  - src/navigation/MainTabs.tsx
  - src/navigation/RootNavigator.tsx
  - src/navigation/types.ts
  - src/screens/auth/BiometricEnrollScreen.tsx
  - src/screens/auth/PinConfirmScreen.tsx
  - src/screens/auth/PinSetupScreen.tsx
  - src/screens/auth/PinUnlockScreen.tsx
  - src/screens/onboarding/OnboardingScreen.tsx
  - src/screens/sanctuary/SanctuaryScreen.tsx
  - src/screens/stubs/TabStub.tsx
  - src/services/biometricService.ts
  - src/services/notificationService.ts
  - src/services/pinService.ts
findings:
  critical: 1
  warning: 4
  info: 4
  total: 9
status: issues_found
---

# Phase 01: Code Review Report

**Reviewed:** 2026-07-12
**Depth:** standard
**Files Reviewed:** 19
**Status:** issues_found

## Summary

Reviewed the full Phase 1 auth funnel: onboarding carousel, PIN setup/confirm, biometric enrollment, PIN unlock, the auth-gate navigator, the main tab shell, and the Sanctuary logout screen, plus their supporting services and components.

The core invariants called out for this review hold up well:
- **PIN never touches SQLite/AsyncStorage** — `pinService.ts` exclusively uses `expo-secure-store` for both the PIN and the biometric-enabled flag. No other module reads/writes those keys.
- **RootNavigator's auth gate does not leak to MainTabs while unauthenticated** — the `hydrated` → `isAuthenticated` → `hasPin` branching in `RootNavigator.tsx` is correctly ordered; `MainTabs` is only reachable via `isAuthenticated === true`, and logout correctly re-derives `PinUnlock` vs `Onboarding` from the still-true `hasPin` flag.
- **Biometric-unavailable handling degrades silently** — `PinConfirmScreen` and `PinUnlockScreen` both gate `authenticate()` behind an explicit `isBiometricAvailable()` (and, for unlock, `getBiometricEnabled()`) check before ever invoking the OS prompt, matching the locked D-02/D-03 decisions.

The main risk found is a single structural gap: none of the `expo-secure-store` calls that gate the auth flow (`RootNavigator` hydration, PIN setup/verify, biometric-enabled flag) have any error handling, and a rejection in any of them can strand the app indefinitely on the splash/loading screen with no path forward — this is a real risk on iOS simulators without a device passcode set (a documented `expo-secure-store` failure mode) and on Expo Web, where `expo-secure-store` is unsupported entirely.

## Critical Issues

### CR-01: Unhandled SecureStore rejections can strand the app on the loading screen indefinitely

**File:** `src/navigation/RootNavigator.tsx:19-28`
**Issue:** `hydrate()` is an async function invoked fire-and-forget inside `useEffect` with no `.catch()` and no surrounding try/catch. If either `hasStoredPin()` or `getBiometricEnabled()` (both back onto `SecureStore.getItemAsync`, see `src/services/pinService.ts:12-14, 25-27`) rejects, `setHydrated(true)` is never reached, and `RootNavigator` renders the `Ionicons name="leaf"` loading view forever with no error surfaced to the user and no retry path.

This is not a theoretical edge case:
- `expo-secure-store` is documented to throw on iOS simulators/devices without a passcode configured — a common state for fresh simulators used during development and CI.
- `expo-secure-store` has **no web implementation** and throws an `UnavailabilityError` for every call. Since CLAUDE.md lists Expo Web (`expo start --web`) as a supported platform, running the app on web will hang at this exact hydration step, and later throw again the moment a user reaches `PinSetupScreen` → `PinConfirmScreen` → `setPin()` (`src/services/pinService.ts:8-10`).

Contrast this with `App.tsx:22-29`, which already has an explicit `error` state and fallback UI for `initDatabase()`/font-loading failures — `RootNavigator`'s hydration path has no equivalent safety net, which is an inconsistency in how failure is handled across the two bootstrap layers.

**Fix:**
```typescript
// src/navigation/RootNavigator.tsx
const [hydrated, setHydrated] = useState(false)

useEffect(() => {
  async function hydrate() {
    try {
      const storedPin = await hasStoredPin()
      const biometricEnabled = await getBiometricEnabled()
      useAuthStore.getState().setHasPin(storedPin)
      useAuthStore.getState().setBiometricEnabled(biometricEnabled)
    } catch (e) {
      // Fail safe: treat as a fresh install rather than hanging forever.
      useAuthStore.getState().setHasPin(false)
      useAuthStore.getState().setBiometricEnabled(false)
    } finally {
      setHydrated(true)
    }
  }
  hydrate()
}, [])
```
Apply the same try/catch discipline to `setPin`/`verifyPin` call sites in `PinConfirmScreen.tsx:36` and `PinUnlockScreen.tsx:62` so a SecureStore failure surfaces as an inline error rather than leaving the keypad silently unresponsive. If Web is genuinely in scope for this phase, `pinService.ts` needs an explicit `Platform.OS === 'web'` guard with a documented fallback (or Web should be excluded from the auth gate entirely).

## Warnings

### WR-01: Auth-critical async calls have no error handling, risking a silently stuck UI

**File:** `src/screens/onboarding/OnboardingScreen.tsx:31-34`, `src/screens/auth/BiometricEnrollScreen.tsx:14-28`, `src/screens/auth/PinUnlockScreen.tsx:25-38`
**Issue:** Several user-facing handlers await service calls with no try/catch:
- `handleFinish` in `OnboardingScreen.tsx:31-34` awaits `requestNotificationPermission()` (`src/services/notificationService.ts:5-10`, itself un-guarded) before calling `navigation.navigate('PinSetup')`. If `Notifications.getPermissionsAsync()`/`requestPermissionsAsync()` throws, the user is stuck on the onboarding slide with no forward path and no error shown.
- `handleEnable`/`handleSkip` in `BiometricEnrollScreen.tsx:14-28` await `authenticate()` / `setBiometricEnabled()` with no catch; a thrown error leaves the user stuck on the enroll screen with the CTA appearing unresponsive.
- `attemptBiometric` in `PinUnlockScreen.tsx:25-38` awaits `isBiometricAvailable()`, `getBiometricEnabled()`, and `authenticate()` with no catch; a rejection here is silently swallowed (uncaught promise rejection) and the user is left on the unlock screen without the expected auto-prompt, with no diagnostic signal.

**Fix:** Wrap each of these in try/catch and fail toward the safer/expected UX path (e.g., proceed to `PinSetup` even if notification permission request fails; treat any biometric error the same as `ok === false` and let the user fall back to PIN):
```typescript
async function handleFinish() {
  try {
    await requestNotificationPermission()
  } catch {
    // Non-fatal — reminders are opt-in; do not block PIN setup on a permission-prompt failure.
  }
  navigation.navigate('PinSetup')
}
```

### WR-02: No throttling/lockout on repeated PIN attempts

**File:** `src/services/pinService.ts:16-19`, `src/screens/auth/PinUnlockScreen.tsx:61-72`
**Issue:** `verifyPin()` performs a plain string comparison with no attempt counter, backoff, or lockout. `PinUnlockScreen` allows unlimited immediate retries after a wrong-PIN shake/error clears (`ERROR_CLEAR_MS = 1500`). For an on-device financial app this allows unlimited brute-force guessing of a 6-digit PIN if the device itself is unlocked/compromised.
**Fix:** Track failed attempt count (in-memory or in `authStore`) and introduce an increasing delay or a temporary lockout after N consecutive failures (e.g., 5 failures → 30s cool-down), surfaced via the existing error-banner pattern.

### WR-03: `TimePickerDrum` scroll-index math ignores the leading content padding

**File:** `src/components/TimePickerDrum.tsx:59-64`
**Issue:** `getItemLayout` returns `offset: ITEM_HEIGHT * index`, but `contentContainerStyle` adds `paddingVertical: ITEM_HEIGHT * Math.floor(VISIBLE_ROWS / 2)` (40px) before the first item. `initialScrollIndex`/`scrollToIndex` computed from `getItemLayout` do not account for that leading padding, so the item that ends up vertically centered in the 3-row viewport can be off by one row from `selectedIndex` on initial mount and after any programmatic scroll.
**Fix:** Either drop the `contentContainerStyle` padding and rely purely on `getItemLayout`-driven centering via a `ListHeaderComponent`/`ListFooterComponent` of height `ITEM_HEIGHT`, or account for the padding in `getItemLayout`'s offset (`offset: PADDING + ITEM_HEIGHT * index`), then verify visually on device.

### WR-04: `AuthStack` back-gesture is only disabled on entry/unlock screens, not on the just-set-PIN path

**File:** `src/navigation/AuthStack.tsx:24-28`
**Issue:** `gestureEnabled: false` is applied to `Onboarding` and `PinUnlock` only. `PinConfirm` and `BiometricEnroll` retain the default swipe-back gesture, so a user who has already set a PIN can swipe back from `BiometricEnroll` into `PinConfirm` and then again into `PinSetup`, re-entering the setup flow after already completing it (`hasPin` is already `true` at that point, but the screens re-run their local flow unconditionally, letting the user overwrite an already-set PIN mid-flow with no warning that a PIN already exists).
**Fix:** Disable `gestureEnabled` on `PinConfirm` and `BiometricEnroll` as well, or add a guard so re-entering `PinSetup`/`PinConfirm` while `hasPin` is already `true` shows an explicit "you already have a PIN" state rather than silently overwriting it.

## Info

### IN-01: Onboarding reminder preferences are collected but never persisted

**File:** `src/screens/onboarding/OnboardingScreen.tsx:22-24, 31-34`
**Issue:** `reminderTime`, `cashReminderEnabled`, and `stackReminderEnabled` are local component state fed by `TimePickerDrum`/`Switch`, but `handleFinish` only calls `requestNotificationPermission()` — none of these three values are ever written anywhere (no `settingsStore`, no SQLite, no SecureStore). The values are silently discarded when the component unmounts after navigating to `PinSetup`. This matches the "Phase 1 scope: request only" comment in `notificationService.ts:2`, so it may be an intentional deferral, but the UI currently implies these choices are saved.
**Fix:** Either persist the three values now (even to a lightweight local store) or add a visible note that reminder configuration will be available in full once Sanctuary/Settings (Phase 7) ships, so the UI doesn't imply a saved preference that doesn't exist yet.

### IN-02: Digit keys on `NumericKeypad` are missing accessibility labels

**File:** `src/components/NumericKeypad.tsx:26-34, 46-52`
**Issue:** Only the backspace key has `accessibilityLabel="Delete"` (line 41). The 0-9 digit `TouchableOpacity`s rely on visible `Text` content, which screen readers do read, but an explicit `accessibilityLabel` (e.g., "Digit 5") would be more robust to future styling changes and consistent with the backspace key's treatment.
**Fix:** Add `accessibilityLabel={`Digit ${digit}`}` to each digit `TouchableOpacity`.

### IN-03: Logout has no confirmation step

**File:** `src/screens/sanctuary/SanctuaryScreen.tsx:12-14`
**Issue:** `handleLogout` calls `useAuthStore.getState().logout()` directly on a single tap with no confirmation dialog. Given this button sits alone on the Sanctuary stub screen, an accidental tap immediately drops the user back to `PinUnlock`. Low impact today (PIN is not deleted, so recovery is just re-entering the PIN) but worth flagging before Phase 7 builds out full Sanctuary settings.
**Fix:** Add a simple confirm step (native `Alert.alert` or in-house confirm sheet) before calling `logout()`.

### IN-04: Onboarding slides are modeled as an array of pre-rendered JSX elements rather than data-driven `renderItem`

**File:** `src/screens/onboarding/OnboardingScreen.tsx:41-101, 105-114`
**Issue:** `slides` is a `JSX.Element[]` built fresh on every render (including on every `TimePickerDrum`/`Switch` state change on slide 3) and passed to `FlatList`'s `data` prop with `renderItem={({ item }) => item}`. This works but is an atypical `FlatList` usage pattern — the more idiomatic approach is a data array (e.g., slide IDs) with a `renderItem` that switches on the ID. The current approach makes it easy to accidentally introduce keys/props that don't match `keyExtractor`, and couples all three slides' re-render lifecycles to any slide's local state changes.
**Fix:** Refactor `slides` into a plain data array (`['welcome', 'privacy', 'reminders']`) and move the JSX into a `renderSlide(id)` function referenced from `renderItem`.

---

_Reviewed: 2026-07-12_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
