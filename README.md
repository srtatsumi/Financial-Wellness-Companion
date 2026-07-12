# Financial Wellness Companion

A unified UPI payment initiator + expense tracker for Android and iOS. Send UPI payments, log cash spending, and track everything in one calm place — with a dedicated screen (**The Stack**) for resolving the "stuck payment" problem inherent to UPI processing limbo.

**Core value:** Confirmed spending only, calm UI — you always know exactly what left your wallet, with zero noise from processing or failed states.

No cloud, no SMS access, no login account. All data lives on-device.

## Tech Stack

- **React Native 0.81.5** + **Expo SDK 54** (Managed Workflow, New Architecture enabled)
- **TypeScript** (strict mode)
- **expo-sqlite** — primary local data store
- **expo-secure-store** — PIN storage only
- **expo-local-authentication** — biometric unlock
- **Zustand** — reactive state layered over SQLite
- **React Navigation** — auth-gated stack + bottom tabs

## Getting Started

```bash
npm install
npx expo start
```

Scan the QR code with the **Expo Go** app (Android/iOS), or press `a` / `i` for an emulator/simulator.

> UPI payment testing requires a physical Android device — emulators can't handle `upi://` deep links.

## Project Status

Built using a phase-based planning workflow ([GSD](https://github.com)) tracked under `.planning/`.

| Phase | Status |
|-------|--------|
| 1. Foundation + Auth | ✅ Complete — onboarding, PIN setup/unlock, biometrics, navigation shell |
| 2. Pay Bridge + UPI Flow | Not started |
| 3. Cash Entry + The Stack | Not started |
| 4. Garden + History | Not started |
| 5. Notifications | Not started |
| 6. Growth + CSV Export | Not started |
| 7. Sanctuary + Dark Mode | Not started |
| 8. Pre-Launch + EAS Build | Not started |

See `.planning/ROADMAP.md` for full phase details and `.planning/REQUIREMENTS.md` for the requirements traceability table.

## Project Structure

```
src/
  constants/     Design tokens (colors, typography, spacing) + static lookup tables
  db/            SQLite schema, singleton init/access
  store/         Zustand stores (auth, transactions)
  services/      Side-effectful wrappers (secure-store, biometrics, notifications)
  components/    Shared UI primitives (PinDots, NumericKeypad, PillButton, ...)
  screens/       Screen-level compositions, grouped by feature area
  navigation/    RootNavigator (auth gate), AuthStack, MainTabs
  hooks/         Bootstrap and derived-data hooks
designs/         Screen design reference PNGs (see designs/DESIGNS.md)
PRODUCT.md       Authoritative product spec (PRD)
.planning/       Phase plans, requirements, roadmap, verification reports
```

## Design Reference

Every screen has a corresponding design PNG in `designs/` (mapped in `designs/DESIGNS.md`). When implementing or reviewing any screen, the design PNG is the visual source of truth; `PRODUCT.md` covers behavior.

## Constraints

- Android + iOS only — no web target (mobile-first)
- No `SMS_READ` permission — UPI results are read via callback only
- No cloud sync — all data stays on-device
- PIN stored exclusively in `expo-secure-store` — never SQLite, never AsyncStorage
