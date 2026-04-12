# Technology Stack

**Analysis Date:** 2026-04-12

## Languages

**Primary:**
- TypeScript 5.9 - All source files (`src/`, `App.tsx`, `index.ts`)

**Secondary:**
- TSX (React JSX with TypeScript) - Component files (`App.tsx`)

## Runtime

**Environment:**
- React Native 0.81.5 — Mobile runtime (iOS + Android + Web via Expo)
- New Architecture enabled (`newArchEnabled: true` in `app.json`)

**Package Manager:**
- npm
- Lockfile: `package-lock.json` present

## Frameworks

**Core:**
- Expo ~54.0.33 — Managed workflow for React Native; provides SDK modules, dev server, and build tooling
- React 19.1.0 — UI library
- React Native 0.81.5 — Cross-platform mobile framework

**Navigation:**
- `@react-navigation/native` ^7.2.2 — Core navigation container
- `@react-navigation/bottom-tabs` ^7.15.9 — Tab bar navigation
- `@react-navigation/stack` ^7.8.10 — Stack navigator for screen transitions

**State Management:**
- Zustand ^5.0.12 — Global state stores; used in `src/store/authStore.ts` and `src/store/transactionStore.ts`

**Build/Dev:**
- TypeScript compiler ~5.9.2 — Type checking
- `tsconfig.json` extends `expo/tsconfig.base` with `strict: true`

## Key Dependencies

**Critical:**
- `expo-sqlite` ~16.0.10 — Local SQLite database (primary data store); WAL mode enabled; singleton pattern in `src/db/database.ts`
- `expo-secure-store` ~15.0.8 — Encrypted key-value storage; used for PIN persistence
- `expo-local-authentication` ~17.0.8 — Biometric authentication (fingerprint/face)
- `expo-notifications` ~0.32.16 — Push and local notifications
- `zustand` ^5.0.12 — In-memory state management layered on top of SQLite

**UI & Interaction:**
- `react-native-gesture-handler` ^2.31.1 — Touch gesture primitives
- `react-native-reanimated` ^4.3.0 — Performant animations
- `react-native-safe-area-context` ^5.7.0 — Safe area insets
- `react-native-screens` ^4.24.0 — Native screen containers
- `react-native-svg` ^15.15.4 — SVG rendering
- `expo-status-bar` ~3.0.9 — Status bar control
- `expo-font` ~14.0.11 — Custom font loading

**Utilities:**
- `uuid` ^13.0.0 — UUID generation for transaction IDs
- `expo-camera` ~17.0.10 — Camera access
- `expo-barcode-scanner` ^13.0.1 — QR/barcode scanning (UPI QR codes)
- `expo-sharing` ~14.0.8 — Native share sheet

## Configuration

**Environment:**
- No `.env` file detected; app has no remote API calls requiring secrets
- All data is stored locally on-device

**Build:**
- `app.json` — Expo app config (slug: `fwc`, orientation: portrait)
- `tsconfig.json` — TypeScript config extending `expo/tsconfig.base` with strict mode
- Expo plugins registered: `expo-sqlite`, `expo-secure-store`, `expo-barcode-scanner`, `expo-font`

## Platform Requirements

**Development:**
- Node.js (version not pinned — no `.nvmrc`)
- Expo CLI (`expo start`)
- iOS Simulator or Android Emulator, or Expo Go app on a physical device

**Production:**
- Targets: iOS (supports tablet), Android (edge-to-edge, adaptive icon)
- Web: supported via Expo web (`expo start --web`)
- Android package: adaptive icon with edge-to-edge and predictive back disabled

---

*Stack analysis: 2026-04-12*
