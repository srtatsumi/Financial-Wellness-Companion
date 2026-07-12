# Financial Wellness Companion

## What This Is

A unified UPI payment initiator + expense tracker for Android and iOS. Users send UPI payments, log cash spending, and track everything in one calm place. The app handles the "stuck payment" problem (UPI processing limbo) via a dedicated resolution screen called The Stack. No cloud, no SMS, no login account — all data lives on-device.

## Core Value

Confirmed spending only, calm UI — the user always knows exactly what left their wallet, with zero noise from processing or failed states.

## Requirements

### Validated

<!-- Shipped and confirmed valuable. -->

- ✓ Project setup — Expo SDK 54, TypeScript strict mode, React Navigation, Zustand — existing
- ✓ Design tokens — colors, typography, spacing, radius, shadow — `src/constants/` — existing
- ✓ Category constants — 8 categories with id/label/icon/color — `src/constants/categories.ts` — existing
- ✓ UPI app constants — 6 apps with id/label/color/package — `src/constants/upiApps.ts` — existing
- ✓ SQLite schema — `transactions` table + `schema_version` — `src/db/schema.ts` — existing
- ✓ Database singleton — `initDatabase()` / `getDb()` with WAL mode — `src/db/database.ts` — existing
- ✓ Zustand auth store — `isAuthenticated`, `hasPin`, `biometricEnabled` — `src/store/authStore.ts` — existing
- ✓ Zustand transaction store — `gardenTotal`, `stackCount`, `recentBlooms` — `src/store/transactionStore.ts` — existing
- ✓ Onboarding flow — 3-slide carousel with privacy messaging and reminder time picker — `src/screens/onboarding/OnboardingScreen.tsx` — Phase 1
- ✓ PIN Setup/Confirm screens — 6-digit entry with confirm step, secure-store persistence — `src/screens/auth/PinSetupScreen.tsx`, `PinConfirmScreen.tsx` — Phase 1
- ✓ Biometric Enroll + PIN Unlock screens — biometric auto-prompt with 6-digit PIN fallback, brute-force lockout — `src/screens/auth/BiometricEnrollScreen.tsx`, `PinUnlockScreen.tsx` — Phase 1
- ✓ Navigation shell — RootNavigator auth gate, AuthStack, MainTabs (6-tab skeleton) — `src/navigation/` — Phase 1
- ✓ Sanctuary Log Out stub — minimal placeholder with functional Log Out button — `src/screens/sanctuary/SanctuaryScreen.tsx` — Phase 1

### Active

<!-- Current scope. Building toward these. -->

**Pay (Week 3–4)**
- [ ] Pay Bridge screen — amount + UPI ID input, 2×2 UPI app grid, validation, error state
- [ ] UPI deep link service — build `upi://pay` intent, fire via expo-linking, read callback
- [ ] Status screen — "Payment Recorded" confirmation with category chips and "Something wrong?" flow
- [ ] Cash Entry screen — amount input, category chips, backdate (30 days), save to SQLite

**Core Screens (Week 5–6)**
- [ ] Garden screen — monthly confirmed total, Recent Blooms (last 3), empty state, History link
- [ ] History screen — filter tabs (All/UPI/Cash/Failed), date-grouped rows, tap to detail
- [ ] Transaction Detail screen — editable category + note, share, "Something wrong?" option
- [ ] The Stack screen — swipeable resolve/dismiss cards, dot pagination, badge count, empty state

**Background & Notifications (Week 7)**
- [ ] 5-minute background timer — checks orphaned `status=processing` every 60s → `in_stack=1`
- [ ] EOD Cash Reminder notification — daily at user-set time, deep links to Cash Entry
- [ ] EOD Stack Reminder notification — daily if `stackCount > 0`, deep links to Stack
- [ ] Weekly Bloom notification — Sunday at user-set time, deep links to Growth

**Insights & Settings (Week 8–9)**
- [ ] Growth screen — bubble chart (packed circles, sqrt scale), breakdown list, month navigator, export
- [ ] Sanctuary screen — profile card, reminder toggles + time pickers, security toggles, Log Out
- [ ] Dark mode — full token-mapped dark theme across all screens
- [ ] Settings store — `darkMode`, `cashReminderEnabled/Time`, `stackReminderEnabled/Time`, `weeklyBloomEnabled/Time`, `userName`

**Polish & Launch (Week 10–13)**
- [ ] Accessibility — screen reader labels, minimum touch targets, contrast check
- [ ] Shimmer loading states — skeleton screens while DB queries run
- [ ] SVG illustrations — seedling (Garden empty), zen-garden (Stack empty), sprout (Growth empty)
- [ ] Edge case handling — concurrent transactions, app backgrounded mid-payment, DB errors
- [ ] Real-device UPI testing — Android physical device, all 6 UPI apps
- [ ] Beta — 10–20 users, feedback collection
- [ ] EAS Build + Play Store + App Store submission

### Out of Scope

- SMS_READ permission — deliberate privacy decision; UPI result read via callback only
- Cloud sync / remote backend — local-only is a core product principle
- In-app account / login — PIN + biometric is the only auth mechanism
- Real-time bank balance — no bank API integration
- Multiple UPI profiles per user — single identity for v1
- Web support — mobile-first; Expo web possible but not a v1 target
- OAuth or social login — not needed without a cloud account

## Context

- **PRD:** `PRODUCT.md` in project root is the authoritative product specification (PRD v4.0 Final, March 2026). All screen specs, design decisions, and build order live there.
- **UPI testing:** Requires physical Android device — emulators cannot handle UPI deep links.
- **Fonts:** Playfair Display (headings/amounts) and Nunito (body) are loaded via expo-font. Space Mono used for all numeric/ID/date display.
- **Transaction status rule:** Garden total = `status='success'` only. Failed never shown in Garden. Cash always `status='success'`, never enters The Stack.
- **Save-before-fire rule:** Write to SQLite BEFORE firing the UPI intent — zero data loss if app crashes mid-payment.
- **Phase 1 complete:** Foundation (constants, db, store) + full auth funnel shipped — onboarding, PIN setup/confirm, biometric enroll, PIN unlock (with brute-force lockout), navigation shell (RootNavigator/AuthStack/MainTabs), Sanctuary logout stub. `App.tsx` mounts the real navigation tree; the plan-01 placeholder is gone.

## Constraints

- **Tech stack:** React Native 0.81.5 + Expo Managed Workflow SDK 54 — no ejecting, Expo plugins only
- **New Architecture:** `newArchEnabled: true` in `app.json` — use New Arch-compatible libraries only
- **Data storage:** expo-sqlite (primary), expo-secure-store (PIN only) — no AsyncStorage for sensitive data
- **Permissions:** No `SMS_READ`, no location (unless UPI callback requires), camera for QR only
- **Platform:** Android + iOS primary targets; portrait orientation locked
- **Package manager:** npm (lockfile present — do not switch to yarn/pnpm)
- **TypeScript:** Strict mode enabled — no `any` escapes, no `@ts-ignore` without justification

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Local-only data (no cloud) | Privacy-first; removes auth complexity and server costs for v1 | — Pending |
| UPI deep link (not SMS parsing) | Avoids SMS_READ permission; works within Play Store policy | — Pending |
| expo-sqlite as primary store | Offline-first, structured queries, no sync overhead | — Pending |
| Expo Managed Workflow | EAS Build for store submission; no native module maintenance | — Pending |
| Zustand for state | Lightweight, no boilerplate; layered on top of SQLite for reactivity | — Pending |
| "Payment Recorded" not "Payment Successful" | UPI result is ambiguous until bank confirms; honest UX | — Pending |
| 5-min processing timeout → The Stack | Prevents orphaned processing records; gives user control | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-07-12 after Phase 1 (Foundation + Auth) completion*
