# Phase 1: Foundation + Auth - Context

**Gathered:** 2026-07-12
**Status:** Ready for planning
**Mode:** Gap closure (--gaps) — bootstrap plumbing (01-01) already executed; this context covers the remaining auth funnel work identified in 01-VERIFICATION.md

<domain>
## Phase Boundary

Users can open the app, complete onboarding, set a PIN, optionally enroll biometrics, and unlock with biometric or PIN on every subsequent launch. Auth-gated navigation (RootNavigator/AuthStack/MainTabs) must route unauthenticated users to AuthStack only. A minimal Log Out must exist so AUTH-08 is satisfiable in this phase.

Per 01-VERIFICATION.md, none of this exists yet beyond an orphaned `authStore.ts`. This context covers the gaps: onboarding carousel, PIN setup/confirm, biometric enrollment, PIN unlock, navigation shell, and Sanctuary logout stub.

</domain>

<decisions>
## Implementation Decisions

### Sanctuary / Logout Scope (Phase 1 vs Phase 7)
- **D-01:** MainTabs' Sanctuary tab stays a placeholder stub per the UI-SPEC ("Phase 1: all tab screen bodies are placeholder stubs"), EXCEPT it must include one functional "Log Out" button wired to `authStore.logout()`. No profile card, no reminder toggles, no dark mode toggle — those are Phase 7 (SANC-01 through SANC-07). This is the minimum needed to satisfy AUTH-08 in this phase without pulling Phase 7 scope forward.

### Biometric Hardware Unavailable
- **D-02:** If `expo-local-authentication`'s `hasHardwareAsync()` or `isEnrolledAsync()` returns false, BiometricEnrollScreen is skipped entirely (silent) — navigate straight from PinConfirmScreen to MainTabs. No "biometrics not available" messaging; keeps the calm-UI product philosophy (PROJECT.md Core Value) and avoids a dead-end screen.
- **D-03:** On PinUnlockScreen, the same hardware/enrollment check gates whether the automatic biometric prompt fires at all. If unavailable, the screen behaves as PIN-only from the start (no failed-prompt flash, no biometric icon).

### Re-lock / Session Persistence Scope
- **D-04:** No auto-lock-on-background behavior in Phase 1. `authStore.isAuthenticated` remains true for the lifetime of the app process once set (in-memory only, per PROJECT.md — "Session state in authStore is in-memory only (does not persist across process kill)"). Backgrounding and resuming the app does NOT force re-authentication. Auto-Lock configuration (SANC-03) is explicitly Phase 7 scope — do not implement any AppState-driven re-lock listener in this phase.

### Claude's Discretion
- Exact file/folder layout under `src/screens/auth/`, `src/screens/onboarding/`, `src/navigation/` — follow existing project conventions (camelCase files, PascalCase components, `// path` header comment).
- Whether PIN entry state lives in local component state vs a small dedicated hook — implementation detail, not user-facing.
- Exact `expo-secure-store` key names for the PIN — internal detail, not user-facing (must never be SQLite/AsyncStorage per AUTH-09 and CLAUDE.md constraints).
- MainTabs tab bodies for Pay/Cash/Growth/Stack remain placeholder stubs (per UI-SPEC) — only Sanctuary needs the Log Out button addition (D-01).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Design contract (screen-by-screen, MANDATORY)
- `.planning/phases/01-foundation-auth/01-UI-SPEC.md` — approved design contract for Splash, Onboarding (3 slides), PIN Setup/Confirm, Biometric Enroll, PIN Unlock, RootNavigator/AuthStack/MainTabs. Covers exact copy, colors, spacing, typography, and animation contracts. This is the primary implementation reference for every screen in this phase.

### Requirements & verification
- `.planning/REQUIREMENTS.md` — AUTH-01 through AUTH-09 acceptance criteria
- `.planning/phases/01-foundation-auth/01-VERIFICATION.md` — exact gaps found (missing screens, missing navigation, false AUTH-07 completion claim already corrected)
- `.planning/phases/01-foundation-auth/01-01-SUMMARY.md` — what the bootstrap plan (already done) provides: `useAppBootstrap` hook, `App.tsx` gate on `dbReady && fontsReady`

### Project-level constraints
- `PRODUCT.md` — authoritative PRD; §6.1 onward has full screen specs referenced by UI-SPEC
- `.planning/PROJECT.md` — constraints (expo-secure-store for PIN only, no SMS_READ, no AsyncStorage for sensitive data), Key Decisions table
- `designs/DESIGNS.md` — maps design PNGs 01–04 (Splash, Welcome, Onboarding 1–2) to PRODUCT.md sections; PNG = visual truth, PRODUCT.md = behavioral truth

### Existing code (must integrate with, not duplicate)
- `src/store/authStore.ts` — Zustand store already defines `isAuthenticated`, `hasPin`, `biometricEnabled`, `logout()` — currently orphaned, must be wired into RootNavigator/screens
- `src/db/database.ts`, `src/hooks/useAppBootstrap.ts` — DB/font gate already built; do not duplicate bootstrap logic
- `src/constants/colors.ts`, `src/constants/typography.ts` — design tokens; no new colors/fonts may be introduced (UI-SPEC constraint)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/store/authStore.ts` — has the exact shape needed (isAuthenticated, hasPin, biometricEnabled, logout()) but nothing calls its setters yet. Screens should call `useAuthStore.getState()` setters rather than creating parallel state.
- `src/hooks/useAppBootstrap.ts` — `App.tsx` already gates all rendering on `dbReady && fontsReady`; the navigation shell mounts inside that gate, no additional bootstrap wiring needed.

### Established Patterns
- File header convention: every file starts with `// src/path/to/file.ts` + one-line description (per CLAUDE.md).
- Named exports only, no default exports except React components.
- `interface` for object shapes, `type` for derived unions.

### Integration Points
- `App.tsx` currently renders a temporary placeholder (`// TODO(plan-02/03): Replace with <RootNavigator />`) — this is the exact integration point for the navigation shell built in this gap-closure phase.
- No `@react-navigation` usage exists anywhere yet — this phase introduces the first navigator (RootNavigator, AuthStack, MainTabs).

</code_context>

<specifics>
## Specific Ideas

No additional specifics beyond what's captured in 01-UI-SPEC.md — that document is exhaustive for this phase's screens (exact copy, colors, spacing already locked).

</specifics>

<deferred>
## Deferred Ideas

- Full Sanctuary screen (profile card, reminder toggles, dark mode toggle, CSV export, clear cache) — Phase 7 (SANC-01 through SANC-07, DARK-01 through DARK-03)
- Auto-Lock / background re-authentication — Phase 7 (SANC-03)
- "Forgot PIN" recovery flow — explicitly out of scope for the whole product (PIN-loss = data-loss is a deliberate privacy design, per UI-SPEC PIN Unlock screen notes)

</deferred>

---

*Phase: 01-foundation-auth*
*Context gathered: 2026-07-12*
