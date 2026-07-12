---
phase: 01-foundation-auth
fixed_at: 2026-07-12T00:00:00Z
review_path: .planning/phases/01-foundation-auth/01-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase 01: Code Review Fix Report

**Fixed at:** 2026-07-12
**Source review:** .planning/phases/01-foundation-auth/01-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 5 (1 Critical, 4 Warning — Info findings excluded per fix_scope)
- Fixed: 5
- Skipped: 0

## Fixed Issues

### CR-01: Unhandled SecureStore rejections can strand the app on the loading screen indefinitely

**Files modified:** `src/navigation/RootNavigator.tsx`, `src/screens/auth/PinConfirmScreen.tsx`, `src/screens/auth/PinUnlockScreen.tsx`
**Commit:** `ac21763`
**Applied fix:** Wrapped `RootNavigator`'s hydration effect in try/catch/finally — on any `hasStoredPin()`/`getBiometricEnabled()` rejection, the store now fails safe to `hasPin: false` / `biometricEnabled: false` instead of leaving `hydrated` unset, so the app always exits the loading screen. Also wrapped `PinConfirmScreen`'s `setPin()` call in try/catch (surfaces an inline "Couldn't save your PIN" error and lets the user retry instead of silently hanging) and `PinUnlockScreen`'s `verifyPin()` call in try/catch (fails toward the existing "wrong PIN" UX on a SecureStore read error).

### WR-01: Auth-critical async calls have no error handling, risking a silently stuck UI

**Files modified:** `src/screens/onboarding/OnboardingScreen.tsx`, `src/screens/auth/BiometricEnrollScreen.tsx`, `src/screens/auth/PinUnlockScreen.tsx`
**Commit:** `0c1f0b9`
**Applied fix:** Wrapped `handleFinish`'s `requestNotificationPermission()` call in try/catch (non-fatal — proceeds to `PinSetup` regardless). Wrapped `handleEnable`/`handleSkip` in `BiometricEnrollScreen` in try/catch (remain on screen for a failed enable attempt; still authenticate the session on a failed skip-persist). Wrapped `attemptBiometric` in `PinUnlockScreen` in try/catch so a biometric check/prompt failure silently falls back to PIN entry instead of an uncaught rejection.

### WR-02: No throttling/lockout on repeated PIN attempts

**Files modified:** `src/screens/auth/PinUnlockScreen.tsx`
**Commit:** `0dd835d`
**Applied fix:** Added an in-memory `failedAttempts` counter and `lockedUntil` timestamp. After 5 consecutive wrong-PIN attempts (or `verifyPin()` errors), the screen locks input for 30 seconds, ticking down a countdown via the existing error-banner pattern ("Too many attempts. Try again in Xs.") and disabling `handleKeyPress`/`handleBackspace` while locked. Counter resets on success or once the cool-down expires.

### WR-03: `TimePickerDrum` scroll-index math ignores the leading content padding

**Files modified:** `src/components/TimePickerDrum.tsx`
**Commit:** `3f3f249`
**Applied fix:** Extracted the leading/trailing padding into a `DRUM_PADDING` constant and included it in `getItemLayout`'s offset (`DRUM_PADDING + ITEM_HEIGHT * index`) instead of `ITEM_HEIGHT * index` alone, so `initialScrollIndex`/`scrollToIndex` correctly center the selected item within the 3-row viewport. `contentContainerStyle`'s `paddingVertical` now reuses the same constant to keep both values in sync.

### WR-04: `AuthStack` back-gesture is only disabled on entry/unlock screens, not on the just-set-PIN path

**Files modified:** `src/navigation/AuthStack.tsx`
**Commit:** `59cabfe`
**Applied fix:** Added `options={{ gestureEnabled: false }}` to the `PinConfirm` and `BiometricEnroll` screens (matching the existing treatment on `Onboarding`/`PinUnlock`), preventing a user who has already set a PIN from swiping back into `PinConfirm`/`PinSetup` and silently re-entering the setup flow.

## Skipped Issues

None — all in-scope findings were fixed.

---

_Fixed: 2026-07-12_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
