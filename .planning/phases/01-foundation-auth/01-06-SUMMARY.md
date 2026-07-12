---
phase: 01-foundation-auth
plan: 06
subsystem: sanctuary-and-tab-stubs
tags: [sanctuary, logout, tab-stubs, placeholder]

# Dependency graph
requires:
  - phase: 01-foundation-auth (01-02)
    provides: PillButton component, authStore.logout(), colors/typography tokens
provides:
  - "TabStub — reusable labelled placeholder body for the five non-Sanctuary Phase 1 tabs"
  - "SanctuaryScreen — minimal Sanctuary stub with a working Log Out button (D-01 scope)"
affects: [01-foundation-auth wave-3 MainTabs navigator registration]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Placeholder tab bodies share a single reusable TabStub component parameterized by title + Ionicons icon"
    - "Sanctuary logout calls useAuthStore.getState().logout() directly rather than a hook subscription, since the screen has no other reactive auth state to observe"

key-files:
  created:
    - src/screens/stubs/TabStub.tsx
    - src/screens/sanctuary/SanctuaryScreen.tsx
  modified: []

key-decisions:
  - "SanctuaryScreen intentionally omits any Phase 7 settings scope (profile card, reminder toggles, dark mode, CSV export, clear cache) per D-01 — verified via zero-match greps in acceptance criteria"
  - "TabStub built as a standalone component now; MainTabs navigator wiring (rendering TabStub per tab with specific icon/title props) deferred to the wave-3 navigation plan"

requirements-completed: [AUTH-08]

# Metrics
duration: 5min
completed: 2026-07-12
---

# Phase 1 Plan 06: Tab Stubs + Sanctuary Log Out Summary

**Reusable TabStub placeholder component for the five non-Sanctuary tabs, plus a minimal SanctuaryScreen containing the phase's only functional interactive element — a Log Out button wired to authStore.logout() — satisfying AUTH-08 without pulling Phase 7 settings scope forward.**

## Performance

- **Duration:** ~5 min
- **Tasks:** 2
- **Files modified:** 2 (both newly created)

## Accomplishments

- AUTH-08 satisfied: Log Out clears the authenticated session (`isAuthenticated=false`) without touching the stored PIN or any transaction data — enforced structurally via acceptance-criteria greps confirming zero occurrences of `deleteItemAsync`, `setPin`, `DROP TABLE`, or `DELETE FROM` in the screen file
- D-01 scope guard honored: SanctuaryScreen carries no profile card, reminder toggles, dark-mode toggle, CSV export, or clear-cache control — verified via zero-match greps for that Phase 7 vocabulary
- Built a single reusable `TabStub` component (icon + title + "Coming soon") that the wave-3 MainTabs navigator will mount for Pay, Cash, Garden, Growth, and Stack, keeping Phase 1 scoped to "shell wired, no content" per the UI-SPEC

## Task Commits

Each task was committed atomically:

1. **Task 1: Build the reusable TabStub placeholder body** - `f3427da` (feat)
2. **Task 2: Build SanctuaryScreen with a functional Log Out button (AUTH-08 / D-01)** - `79ea149` (feat)

## Files Created/Modified

- `src/screens/stubs/TabStub.tsx` - Centered icon (Ionicons, 48px, `colors.muted`) + title (`fonts.display`, 28px) + "Coming soon" sub-line (`fonts.body`, 16px, `colors.muted`) on `colors.bg` background
- `src/screens/sanctuary/SanctuaryScreen.tsx` - "Sanctuary" heading + "Settings coming soon" sub-line + bottom-anchored `PillButton` labelled "Log Out" that calls `useAuthStore.getState().logout()`

## Decisions Made

- Used `useAuthStore.getState().logout()` directly inside the button handler rather than subscribing via the `useAuthStore()` hook, since SanctuaryScreen renders no other reactive auth-derived UI in this phase — avoids an unnecessary re-render subscription
- Sub-line wording "Settings coming soon" chosen at Claude's discretion per plan's explicit allowance ("Claude's discretion on exact wording")

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. Both tasks typechecked clean (`npx tsc --noEmit` zero errors in target files) and all acceptance-criteria greps passed on first verification pass.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Wave-3 MainTabs navigator can now import `TabStub` and `SanctuaryScreen` and register all six tab routes (Pay/Cash/Garden/Growth/Stack via `<TabStub title=... icon=... />`, Sanctuary via `<SanctuaryScreen />`)
- AUTH-08 (Log Out clears session, preserves PIN/data) is fully implemented at the component level; end-to-end verification (RootNavigator routing back to PinUnlock after logout) will complete once the wave-3 navigators are wired
- No blockers identified

---
*Phase: 01-foundation-auth*
*Completed: 2026-07-12*

## Self-Check: PASSED

Both created files verified present on disk (`src/screens/stubs/TabStub.tsx`, `src/screens/sanctuary/SanctuaryScreen.tsx`); both task commit hashes (`f3427da`, `79ea149`) verified present in `git log --oneline`.
