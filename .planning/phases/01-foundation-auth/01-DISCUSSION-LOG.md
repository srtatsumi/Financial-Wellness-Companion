# Phase 1: Foundation + Auth - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-12
**Phase:** 01-foundation-auth
**Areas discussed:** Sanctuary Log Out scope, Biometric-unavailable handling, Re-lock on background/resume

---

## Sanctuary Log Out scope

| Option | Description | Selected |
|--------|-------------|----------|
| Bare Log Out button on stub | Minimal button wired to authStore.logout(), rest of Sanctuary stays a stub | ✓ (recommended default) |
| Build full Sanctuary now | Pull Phase 7 scope (profile, toggles, dark mode) forward | |
| Defer entirely | Leave AUTH-08 unsatisfied until Phase 7 | |

**User's choice:** Recommended default (user had no strong preference — "I have no idea", deferred to Claude's judgment)
**Notes:** AUTH-08 is mapped to Phase 1 in REQUIREMENTS.md traceability, so some minimal implementation is required this phase.

---

## Biometric-unavailable handling

| Option | Description | Selected |
|--------|-------------|----------|
| Silent skip | No hardware/enrollment → skip Enroll screen and biometric prompt entirely | ✓ (recommended default) |
| Show message | Display "biometrics not available on this device" | |

**User's choice:** Recommended default
**Notes:** Aligns with PROJECT.md Core Value ("calm UI") — avoids dead-end messaging for a device limitation the user can't act on.

---

## Re-lock on background/resume

| Option | Description | Selected |
|--------|-------------|----------|
| No auto-lock in Phase 1 | Session persists until process kill (matches existing in-memory-only design) | ✓ (recommended default) |
| Add AppState-driven re-lock | Force PIN Unlock on resume from background | |

**User's choice:** Recommended default
**Notes:** Auto-Lock is explicitly scoped to Phase 7 (SANC-03) in REQUIREMENTS.md — adding it now would be scope creep beyond this phase's boundary.

---

## Claude's Discretion

- File/folder layout under src/screens/, src/navigation/ — follows existing project conventions
- PIN entry state management approach (local state vs hook) — implementation detail
- expo-secure-store key naming — internal detail

## Deferred Ideas

- Full Sanctuary screen (Phase 7 — SANC-01 through SANC-07, DARK-01 through DARK-03)
- Auto-Lock / background re-authentication (Phase 7 — SANC-03)
- "Forgot PIN" recovery — permanently out of scope (deliberate privacy design)
