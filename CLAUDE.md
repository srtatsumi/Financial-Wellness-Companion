<!-- GSD:project-start source:PROJECT.md -->
## Project

**Financial Wellness Companion**

A unified UPI payment initiator + expense tracker for Android and iOS. Users send UPI payments, log cash spending, and track everything in one calm place. The app handles the "stuck payment" problem (UPI processing limbo) via a dedicated resolution screen called The Stack. No cloud, no SMS, no login account — all data lives on-device.

**Core Value:** Confirmed spending only, calm UI — the user always knows exactly what left their wallet, with zero noise from processing or failed states.

### Constraints

- **Tech stack:** React Native 0.81.5 + Expo Managed Workflow SDK 54 — no ejecting, Expo plugins only
- **New Architecture:** `newArchEnabled: true` in `app.json` — use New Arch-compatible libraries only
- **Data storage:** expo-sqlite (primary), expo-secure-store (PIN only) — no AsyncStorage for sensitive data
- **Permissions:** No `SMS_READ`, no location (unless UPI callback requires), camera for QR only
- **Platform:** Android + iOS primary targets; portrait orientation locked
- **Package manager:** npm (lockfile present — do not switch to yarn/pnpm)
- **TypeScript:** Strict mode enabled — no `any` escapes, no `@ts-ignore` without justification
<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->
## Technology Stack

## Languages
- TypeScript 5.9 - All source files (`src/`, `App.tsx`, `index.ts`)
- TSX (React JSX with TypeScript) - Component files (`App.tsx`)
## Runtime
- React Native 0.81.5 — Mobile runtime (iOS + Android + Web via Expo)
- New Architecture enabled (`newArchEnabled: true` in `app.json`)
- npm
- Lockfile: `package-lock.json` present
## Frameworks
- Expo ~54.0.33 — Managed workflow for React Native; provides SDK modules, dev server, and build tooling
- React 19.1.0 — UI library
- React Native 0.81.5 — Cross-platform mobile framework
- `@react-navigation/native` ^7.2.2 — Core navigation container
- `@react-navigation/bottom-tabs` ^7.15.9 — Tab bar navigation
- `@react-navigation/stack` ^7.8.10 — Stack navigator for screen transitions
- Zustand ^5.0.12 — Global state stores; used in `src/store/authStore.ts` and `src/store/transactionStore.ts`
- TypeScript compiler ~5.9.2 — Type checking
- `tsconfig.json` extends `expo/tsconfig.base` with `strict: true`
## Key Dependencies
- `expo-sqlite` ~16.0.10 — Local SQLite database (primary data store); WAL mode enabled; singleton pattern in `src/db/database.ts`
- `expo-secure-store` ~15.0.8 — Encrypted key-value storage; used for PIN persistence
- `expo-local-authentication` ~17.0.8 — Biometric authentication (fingerprint/face)
- `expo-notifications` ~0.32.16 — Push and local notifications
- `zustand` ^5.0.12 — In-memory state management layered on top of SQLite
- `react-native-gesture-handler` ^2.31.1 — Touch gesture primitives
- `react-native-reanimated` ^4.3.0 — Performant animations
- `react-native-safe-area-context` ^5.7.0 — Safe area insets
- `react-native-screens` ^4.24.0 — Native screen containers
- `react-native-svg` ^15.15.4 — SVG rendering
- `expo-status-bar` ~3.0.9 — Status bar control
- `expo-font` ~14.0.11 — Custom font loading
- `uuid` ^13.0.0 — UUID generation for transaction IDs
- `expo-camera` ~17.0.10 — Camera access
- `expo-barcode-scanner` ^13.0.1 — QR/barcode scanning (UPI QR codes)
- `expo-sharing` ~14.0.8 — Native share sheet
## Configuration
- No `.env` file detected; app has no remote API calls requiring secrets
- All data is stored locally on-device
- `app.json` — Expo app config (slug: `fwc`, orientation: portrait)
- `tsconfig.json` — TypeScript config extending `expo/tsconfig.base` with strict mode
- Expo plugins registered: `expo-sqlite`, `expo-secure-store`, `expo-barcode-scanner`, `expo-font`
## Platform Requirements
- Node.js (version not pinned — no `.nvmrc`)
- Expo CLI (`expo start`)
- iOS Simulator or Android Emulator, or Expo Go app on a physical device
- Targets: iOS (supports tablet), Android (edge-to-edge, adaptive icon)
- Web: supported via Expo web (`expo start --web`)
- Android package: adaptive icon with edge-to-edge and predictive back disabled
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

## Naming Patterns
- PascalCase for React components: `App.tsx`
- camelCase for non-component modules: `database.ts`, `authStore.ts`, `transactionStore.ts`
- camelCase for constant files: `colors.ts`, `typography.ts`, `categories.ts`, `upiApps.ts`
- Directory names are lowercase and singular: `src/constants/`, `src/db/`, `src/store/`
- camelCase for all functions: `getDb()`, `initDatabase()`, `currentYearMonth()`
- Async functions use descriptive verb names: `refreshGardenTotal()`, `refreshStackCount()`, `refreshRecentBlooms()`
- Boolean setters prefixed with `set`: `setAuthenticated()`, `setHasPin()`, `setBiometricEnabled()`
- camelCase for local variables and exported objects: `colors`, `fonts`, `fontSize`, `spacing`, `radius`, `shadow`
- SCREAMING_SNAKE_CASE for SQL DDL and schema constants: `CREATE_TRANSACTIONS_TABLE`, `ALL_MIGRATIONS`, `SCHEMA_VERSION`, `QUERIES`
- Module-private singletons prefixed with underscore: `_db`
- PascalCase for interfaces: `AuthStore`, `TransactionStore`, `Transaction`
- `type` aliases derived from `as const` arrays use PascalCase with `Id` suffix: `CategoryId`, `UpiAppId`
- Interfaces for store shapes are declared inline in the same file as the store
- Hook-style export named `use[Name]Store`: `useAuthStore`, `useTransactionStore`
- Store interface defined directly above the `create<T>()` call
- Interface name matches store export without `use` prefix: `AuthStore`, `TransactionStore`
## Code Style
- No Prettier or ESLint config files detected — formatting is manually consistent
- Vertical alignment of related object values using spaces (not tabs) for readability:
- Same alignment pattern applied to interface properties:
- No trailing semicolons on object/array literal blocks (TypeScript style, no ASI issues)
- Single quotes for all string literals
- Strict mode enabled (`"strict": true` in `tsconfig.json`)
- Explicit return types on exported async functions: `Promise<void>`
- Generic type parameters on DB queries: `db.getFirstAsync<{ total: number }>(...)`
- `as const` used on literal arrays to derive union types from their values
- `interface` used for object shapes (stores); `type` used for derived union types
## Import Organization
- No path aliases configured — all internal imports use relative paths (`../`, `./`)
## Error Handling
- Guard clauses with thrown `Error` objects for uninitialised state:
- Nullish coalescing for safe default values from DB results:
- No try/catch blocks present in current source — errors propagate to caller
## Comments
- Every source file starts with a `// src/path/to/file.ts` path comment on line 1
- Followed by a brief one-line description of the module's purpose
- Used to annotate design intent on constants (color semantics, font purpose):
- SQL query comments use plain English with domain vocabulary:
- JSDoc used sparingly — one example for `logout()` in authStore:
- Explain non-obvious constants (color hex values, timing thresholds)
- Clarify business rules that aren't apparent from the code (e.g., "Does NOT delete the PIN")
- Annotate SQL pragmas and migration intent
## Function Design
- Async DB operations return `Promise<void>` and write results via Zustand `set()`
- Synchronous getters either return typed values or throw
## Module Design
- Named exports preferred throughout — no default exports except React components (`App.tsx`, `index.ts`)
- Constants exported as named `const` objects from their module
- No barrel `index.ts` files within `src/` — consumers import directly from the specific module file
## Domain Vocabulary
- **Garden** — the monthly spending dashboard view
- **The Stack** — list of unresolved/processing transactions
- **Blooms** — successfully completed transactions (especially recent ones)
- **Entries** — individual transactions (`entry_type`: `'upi'` | `'cash'`)
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

## Pattern Overview
- Fully offline / local-first: all data lives on device in SQLite (`expo-sqlite`)
- No authentication server — PIN stored only in `expo-secure-store`, never transmitted
- Zustand stores act as the reactive bridge between SQLite reads and the UI
- Navigation is the outermost shell; auth state gates the entire app
- Services encapsulate all side-effectful operations (UPI deep links, notifications, CSV export)
## Layers
- Purpose: Design tokens and static lookup tables; zero runtime logic
- Location: `src/constants/`
- Contains: Color palette, typography scale, spacing/radius/shadow tokens, category list, UPI app registry
- Depends on: Nothing
- Used by: All other layers
- Purpose: SQLite initialisation, singleton accessor, DDL migrations, named queries
- Location: `src/db/`
- Contains: `database.ts` (singleton `getDb()`, `initDatabase()`), `schema.ts` (CREATE TABLE DDL + QUERIES constants), planned `queries.ts` (parameterised query functions)
- Depends on: `expo-sqlite`
- Used by: Store layer, services layer
- Purpose: Reactive in-memory state derived from SQLite; single source of truth for UI
- Location: `src/store/`
- Contains: `authStore.ts` (auth session), `transactionStore.ts` (gardenTotal, stackCount, recentBlooms), planned `settingsStore.ts` (dark mode, reminders, user profile)
- Depends on: Database layer (via `getDb()`), `zustand`
- Used by: Screens, hooks, navigation
- Purpose: Side-effectful operations isolated from UI
- Location: `src/services/` (not yet created)
- Planned files: `upiService.ts` (deep link construction + result read), `notificationService.ts` (expo-notifications scheduling), `exportService.ts` (CSV generation)
- Depends on: Database layer, `expo-linking`, `expo-notifications`, `expo-sharing`
- Used by: Screens
- Purpose: Auth-gating and screen routing
- Location: `src/navigation/` (not yet created)
- Planned files: `RootNavigator.tsx` (auth gate), `AuthStack.tsx`, `MainTabs.tsx` (6-item bottom nav), `types.ts` (param list types)
- Depends on: Store layer (authStore), `@react-navigation/*`
- Used by: `App.tsx`
- Purpose: Full-page UI compositions; own their local state, call store refreshes and services
- Location: `src/screens/` (not yet created)
- Planned subdirectories: `auth/`, `garden/`, `pay/`, `status/`, `stack/`, `growth/`, `sanctuary/`
- Depends on: Store layer, services layer, components layer, hooks layer
- Used by: Navigation layer
- Purpose: Reusable UI primitives and domain components
- Location: `src/components/` (not yet created)
- Planned: `ui/` (Card, PillButton, CategoryChip, StatusDot, Toggle), `BloomRow.tsx`, `StackCard.tsx`, `BubbleChart.tsx`, `PinDots.tsx`
- Depends on: Constants layer
- Used by: Screen layer
- Purpose: Encapsulate derived data access and background timers
- Location: `src/hooks/` (not yet created)
- Planned: `useGardenTotal.ts`, `useStackCount.ts`, `useBubbleData.ts`, `useBackgroundTimer.ts` (5-min processing timeout poller)
- Depends on: Store layer, database layer
- Used by: Screen layer
- Purpose: Pure functions with no side effects
- Location: `src/utils/` (not yet created)
- Planned: `formatCurrency.ts` (Indian ₹ formatting), `formatDate.ts`, `uuid.ts`, `upiValidator.ts`
- Depends on: Nothing
- Used by: All layers
## Data Flow
- Zustand stores hold derived aggregates (totals, counts, recent rows) — not the full transaction list
- Full transaction list is queried directly from SQLite in History/Growth screens
- `useBackgroundTimer` (planned hook) polls every 60 seconds to promote stale `processing` rows to `in_stack=1`
## Key Abstractions
- Purpose: Central domain object representing all money movement (UPI or cash)
- Definition: `src/store/transactionStore.ts` (TypeScript interface)
- Fields: `entry_type`, `status`, `in_stack`, `category`, `amount`, `upi_response_code`
- Key invariants: cash always `status='success'`; garden total only sums `status='success'`; failed never shown in garden
- Purpose: Triage queue for unresolved UPI payments
- Represented by: `in_stack=1` flag on transaction rows in SQLite
- Badge driven by: `transactionStore.stackCount`
- Resolution: RESOLVE sets `status='success'`, `in_stack=0`; DISMISS sets `status='failed'`, `in_stack=0`
- Purpose: Single monthly confirmed spending figure shown on home screen
- Derived from: `SUM(amount) WHERE status='success' AND month = currentMonth`
- Never includes processing, failed, or future months
- Purpose: Gate access to app data without a server
- Mechanism: PIN stored in `expo-secure-store`; biometric via `expo-local-authentication`
- Session state in `authStore` is in-memory only (does not persist across process kill)
## Entry Points
- Location: `index.ts` (project root)
- Triggers: Expo runtime (`registerRootComponent`)
- Responsibilities: Registers `App` as root component; no other logic
- Location: `App.tsx` (project root)
- Triggers: Called by Expo after `registerRootComponent`
- Responsibilities (planned): Load custom fonts via `expo-font`, call `initDatabase()`, render `RootNavigator`
- Current state: Placeholder scaffold only (no font loading or DB init yet)
## Error Handling
- UPI response codes explicitly mapped to `status` values (see PRODUCT.md §9); unknown/null codes → `processing`
- DB singleton throws a typed Error if accessed before `initDatabase()` completes
- Form validation errors surface as terracotta border + inline text (no modal popups for input errors)
- "Something wrong?" escape hatch on StatusScreen lets user manually mark a transaction as Stuck or Failed
## Cross-Cutting Concerns
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->
## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, or `.github/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
