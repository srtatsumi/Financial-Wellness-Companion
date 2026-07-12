---
phase: 01-foundation-auth
plan: 07
subsystem: navigation
tags: [navigation, root-navigator, auth-stack, main-tabs, auth-gate, hydration]

# Dependency graph
requires:
  - phase: 01-foundation-auth (01-02)
    provides: pinService (hasStoredPin, getBiometricEnabled), navigation/types.ts, authStore
  - phase: 01-foundation-auth (01-03)
    provides: OnboardingScreen
  - phase: 01-foundation-auth (01-04)
    provides: PinSetupScreen, PinConfirmScreen
  - phase: 01-foundation-auth (01-05)
    provides: BiometricEnrollScreen, PinUnlockScreen
  - phase: 01-foundation-auth (01-06)
    provides: TabStub, SanctuaryScreen
provides:
  - "AuthStack — stack navigator registering all five auth/onboarding screens"
  - "MainTabs — 6-item bottom tab navigator (Garden default, Sanctuary real, rest TabStub)"
  - "RootNavigator — auth gate + launch hydration, single source of truth for AuthStack vs MainTabs"
  - "App.tsx wired to the real navigation tree (plan-01 placeholder removed)"
affects: [all-future-phases — every future screen is registered under AuthStack/MainTabs built here]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "RootNavigator is the sole authority deciding AuthStack vs MainTabs — screens never navigate to MainTabs directly, they flip authStore.isAuthenticated"
    - "Launch hydration (Pitfall 9): hasPin/biometricEnabled always re-read from expo-secure-store in a useEffect before any routing decision is made, never trusted from in-memory defaults"

key-files:
  created:
    - src/navigation/AuthStack.tsx
    - src/navigation/MainTabs.tsx
    - src/navigation/RootNavigator.tsx
  modified:
    - App.tsx

key-decisions:
  - "MainTabs tab bodies wrapped in tiny named function components (PayStub, CashStub, etc.) rather than inline arrow functions passed to `component=`, avoiding React Navigation's re-mount-on-every-render pitfall for inline component props"
  - "Stack badge uses `tabBarBadge={stackCount > 0 ? stackCount : undefined}` exactly as specified — undefined hides the badge natively rather than rendering a 0"
  - "RootNavigator hydration always runs unconditionally on mount (no dbReady check here) since App.tsx already gates RootNavigator's own mount behind dbReady && fontsReady — no duplicate gating"

requirements-completed: [AUTH-07]

# Metrics
duration: 14min
completed: 2026-07-12
---

# Phase 01 Plan 07: Navigation Shell (AuthStack, MainTabs, RootNavigator) Summary

**Wired the previously-orphaned authStore and all five wave-2 auth screens into a real auth-gated navigation tree — RootNavigator now hydrates hasPin/biometricEnabled from expo-secure-store on launch and gates MainTabs strictly behind `isAuthenticated`, correcting the false AUTH-07 completion claim from plan 01-01.**

## Performance

- **Duration:** ~14 min
- **Tasks:** 3
- **Files modified:** 4 (3 created, 1 rewritten)

## Accomplishments

- AUTH-07 satisfied for real: `RootNavigator` renders `MainTabs` only when `useAuthStore(s => s.isAuthenticated)` is `true`; every other state renders `AuthStack`. No route registration anywhere places a MainTabs screen inside AuthStack, so an unauthenticated user structurally cannot reach main-tab content.
- Built `AuthStack` registering all five auth/onboarding screens (`Onboarding`, `PinSetup`, `PinConfirm`, `BiometricEnroll`, `PinUnlock`) headerless, with swipe-back disabled on `Onboarding` and `PinUnlock` per UI-SPEC, and an `initialRouteName` prop driven by RootNavigator.
- Built `MainTabs` with the exact 6-item bottom bar (Pay, Cash, Garden, Growth, Stack, Sanctuary), Garden default-selected, Sanctuary as the real screen from plan 06, the rest as `TabStub`, and a terracotta `tabBarBadge` on Stack driven by `useTransactionStore(s => s.stackCount)`.
- Built `RootNavigator` implementing Pitfall 9: on every mount it re-reads `hasStoredPin()` and `getBiometricEnabled()` from `pinService` (expo-secure-store) and writes them into `authStore` before making any routing decision, showing a leaf-centered loading view (no spinner) until that hydration completes. A returning user (stored PIN) lands on `PinUnlock`; a new user lands on `Onboarding`.
- Rewrote `App.tsx`: removed the plan-01 "Bootstrap OK — navigation shell pending" placeholder, added `NavigationContainer` + `RootNavigator` inside the existing `GestureHandlerRootView`/`SafeAreaProvider`/bootstrap-gate wrappers, which were left unchanged.
- `npx tsc --noEmit` passes with zero errors across the entire project — full integration typecheck confirms every wave-2 screen's prop types line up against `AuthStackParamList`/`MainTabsParamList`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Build AuthStack (Onboarding → PinSetup → PinConfirm → BiometricEnroll; PinUnlock)** - `354d6c1` (feat)
2. **Task 2: Build MainTabs (6-item bottom bar, Garden default, Sanctuary real + TabStubs)** - `479de51` (feat)
3. **Task 3: Build RootNavigator (auth gate + launch hydration) and wire it into App.tsx** - `ca98296` (feat)

## Files Created/Modified

- `src/navigation/AuthStack.tsx` - `createStackNavigator<AuthStackParamList>()`; 5 screens registered, headerless, `gestureEnabled: false` on Onboarding/PinUnlock, accepts `initialRouteName` prop
- `src/navigation/MainTabs.tsx` - `createBottomTabNavigator<MainTabsParamList>()`; 6 tabs with Ionicons, Garden default, Stack terracotta badge, Sanctuary wired to the real screen
- `src/navigation/RootNavigator.tsx` - Auth gate reading `isAuthenticated`/`hasPin` from authStore; launch-hydration `useEffect` calling `hasStoredPin()`/`getBiometricEnabled()`; leaf-centered loading view while hydrating
- `App.tsx` - Placeholder block replaced with `NavigationContainer` wrapping `RootNavigator`; unused `appName`/`tagline` placeholder styles and Text nodes removed; bootstrap gate (dbReady/fontsReady/error views) left unchanged

## Decisions Made

- Used small named function components (`PayStub`, `CashStub`, `GardenStub`, `GrowthStub`, `StackStub`) as MainTabs' `component=` props instead of inline arrow functions, to avoid React Navigation re-creating a new component identity (and thus a fresh mount) on every parent render
- Left `App.tsx`'s error view and pre-ready loading view completely untouched, per the plan's explicit "Keep ... UNCHANGED" instruction — only the placeholder navigation block was replaced

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. All three tasks typechecked clean on first attempt (`npx tsc --noEmit` zero errors project-wide) and all acceptance-criteria greps (route names, gesture flags, icon names, badge/tint colors, hydration calls, placeholder removal) passed on first verification pass.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Roadmap success criteria 1–5 are now all satisfiable end-to-end: fresh install routes to Onboarding → PinSetup → PinConfirm → (BiometricEnroll or direct auth) → MainTabs (Garden default); a returning user with a stored PIN routes to PinUnlock; Log Out from Sanctuary flips `isAuthenticated` false and RootNavigator re-renders AuthStack at `PinUnlock` (stored PIN still present) without touching any data.
- No route in AuthStack renders any MainTabs screen — AUTH-07 elevation-of-privilege threat (T-07-01) is structurally closed.
- No `AppState` listener exists anywhere in `RootNavigator.tsx` (D-04 honored) — grep confirms zero occurrences.
- Phase 1 (Foundation + Auth) navigation shell is complete; Phase 2 (UPI Pay) can begin registering `Pay`/`Cash`/`Garden` real screens directly into the existing `MainTabsParamList` tab slots without any navigator restructuring.

---
*Phase: 01-foundation-auth*
*Completed: 2026-07-12*

## Self-Check: PASSED

- FOUND: src/navigation/AuthStack.tsx
- FOUND: src/navigation/MainTabs.tsx
- FOUND: src/navigation/RootNavigator.tsx
- FOUND: App.tsx (modified)
- FOUND commit: 354d6c1
- FOUND commit: 479de51
- FOUND commit: ca98296
