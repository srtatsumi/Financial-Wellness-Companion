# Codebase Structure

**Analysis Date:** 2026-04-12

## Directory Layout

```
fwc/                              # Project root
├── App.tsx                       # Root component (placeholder — awaiting font load + DB init)
├── index.ts                      # Expo entry point (registerRootComponent)
├── app.json                      # Expo config (plugins, orientation, icons)
├── package.json                  # Dependencies manifest
├── tsconfig.json                 # TypeScript config (strict mode, extends expo/tsconfig.base)
├── PRODUCT.md                    # Product requirements and design reference
├── assets/                       # Static assets (images, fonts)
│   ├── icon.png
│   ├── adaptive-icon.png
│   ├── splash-icon.png
│   ├── favicon.png
│   └── fonts/                    # Local font files (e.g. PlayfairDisplay-SemiBold.ttf)
│       └── (planned — not yet added)
└── src/                          # All application source code
    ├── constants/                # Design tokens and static lookup tables
    │   ├── colors.ts
    │   ├── typography.ts         # fonts, fontSize, spacing, radius, shadow
    │   ├── categories.ts         # CategoryId union type + category list
    │   └── upiApps.ts            # UpiAppId union type + UPI app registry
    ├── db/                       # SQLite database layer
    │   ├── schema.ts             # DDL (CREATE TABLE), QUERIES constants, SCHEMA_VERSION
    │   └── database.ts           # Singleton getDb(), initDatabase()
    ├── store/                    # Zustand global state stores
    │   ├── authStore.ts          # Auth session (isAuthenticated, hasPin, biometricEnabled)
    │   └── transactionStore.ts   # Derived aggregates (gardenTotal, stackCount, recentBlooms)
    ├── services/                 # (planned) Side-effectful operations
    │   ├── upiService.ts         # UPI deep link construction and result handling
    │   ├── notificationService.ts # expo-notifications scheduling
    │   └── exportService.ts      # CSV export via expo-sharing
    ├── navigation/               # (planned) React Navigation setup
    │   ├── RootNavigator.tsx     # Auth gate — renders AuthStack or MainTabs
    │   ├── AuthStack.tsx         # Onboarding → PinSetup → PinUnlock stack
    │   ├── MainTabs.tsx          # 6-item bottom tab navigator
    │   └── types.ts              # RootStackParamList and navigation type exports
    ├── screens/                  # (planned) Full-page screen components
    │   ├── auth/
    │   │   ├── OnboardingScreen.tsx
    │   │   ├── PinSetupScreen.tsx
    │   │   └── PinUnlockScreen.tsx
    │   ├── garden/
    │   │   ├── GardenScreen.tsx
    │   │   ├── HistoryScreen.tsx
    │   │   └── TransactionDetailScreen.tsx
    │   ├── pay/
    │   │   ├── PayBridgeScreen.tsx
    │   │   └── CashEntryScreen.tsx
    │   ├── status/
    │   │   └── StatusScreen.tsx
    │   ├── stack/
    │   │   └── StackScreen.tsx
    │   ├── growth/
    │   │   └── GrowthScreen.tsx
    │   └── sanctuary/
    │       └── SanctuaryScreen.tsx
    ├── components/               # (planned) Reusable UI components
    │   ├── ui/                   # Primitive design-system components
    │   │   ├── Card.tsx
    │   │   ├── PillButton.tsx
    │   │   ├── CategoryChip.tsx
    │   │   ├── StatusDot.tsx
    │   │   └── Toggle.tsx
    │   ├── BloomRow.tsx          # Transaction row used in GardenScreen
    │   ├── StackCard.tsx         # Swipeable resolution card in StackScreen
    │   ├── BubbleChart.tsx       # Packed-circle category spend chart in GrowthScreen
    │   └── PinDots.tsx           # 6-dot PIN display component
    ├── hooks/                    # (planned) Custom React hooks
    │   ├── useGardenTotal.ts
    │   ├── useStackCount.ts
    │   ├── useBubbleData.ts
    │   └── useBackgroundTimer.ts # 60s polling loop for stale processing transactions
    └── utils/                    # (planned) Pure helper functions
        ├── formatCurrency.ts     # Indian rupee formatting (₹1,00,000)
        ├── formatDate.ts
        ├── uuid.ts
        └── upiValidator.ts       # UPI ID format validation regex
```

## Directory Purposes

**`src/constants/`:**
- Purpose: Single source of truth for all design tokens and static data
- Contains: Color palette object, typography scale, spacing/radius/shadow tokens, category definitions with icons and colors, UPI app registry with package names
- Key files: `src/constants/colors.ts`, `src/constants/typography.ts`, `src/constants/categories.ts`, `src/constants/upiApps.ts`
- Note: `typography.ts` also exports `spacing`, `radius`, and `shadow` — not a separate `spacing.ts` file

**`src/db/`:**
- Purpose: All SQLite concerns — schema definition, migrations, database initialisation, and named query strings
- Contains: DDL statements exported as string constants, migration array `ALL_MIGRATIONS`, singleton pattern via `getDb()` / `initDatabase()`
- Key files: `src/db/schema.ts` (schema + query constants), `src/db/database.ts` (lifecycle)

**`src/store/`:**
- Purpose: Zustand global stores — reactive state that drives UI re-renders
- Contains: Auth session store, transaction aggregate store, planned settings store
- Key files: `src/store/authStore.ts`, `src/store/transactionStore.ts`
- Planned: `src/store/settingsStore.ts` (darkMode, reminder settings, userName)

**`src/services/` (planned):**
- Purpose: Isolate all side effects from screen components
- Contains: UPI intent firing and result parsing, notification scheduling, data export

**`src/navigation/` (planned):**
- Purpose: Declare all routes and the auth gate
- Contains: Navigator components and TypeScript param list types

**`src/screens/` (planned):**
- Purpose: Full-screen page components; own local form state; delegate business logic to services and stores
- Organised by feature domain (auth, garden, pay, status, stack, growth, sanctuary)

**`src/components/` (planned):**
- Purpose: Shared UI components consumed by multiple screens
- `ui/` holds stateless primitives; root-level files hold domain-specific composites

**`src/hooks/` (planned):**
- Purpose: Extract data-fetching and timer logic out of screen components

**`src/utils/` (planned):**
- Purpose: Pure functions with no imports from other `src/` layers

**`assets/`:**
- Purpose: Static files bundled by Expo (icons, splash, fonts, illustrations)
- Generated: No
- Committed: Yes

## Key File Locations

**Entry Points:**
- `index.ts`: Expo root — calls `registerRootComponent(App)`
- `App.tsx`: Root component — will host font loading, DB init, and `RootNavigator` render

**Configuration:**
- `app.json`: Expo SDK config, plugins list (`expo-sqlite`, `expo-secure-store`, `expo-barcode-scanner`, `expo-font`), platform settings
- `package.json`: Dependency versions
- `tsconfig.json`: TypeScript strict mode

**Design Tokens:**
- `src/constants/colors.ts`: All color values
- `src/constants/typography.ts`: Font names, font sizes, spacing, radius, shadow

**Database:**
- `src/db/schema.ts`: Authoritative schema and query strings
- `src/db/database.ts`: `initDatabase()` must be called once at app launch; `getDb()` used everywhere else

**State:**
- `src/store/authStore.ts`: `useAuthStore` — read `isAuthenticated` to gate navigation
- `src/store/transactionStore.ts`: `useTransactionStore` — `gardenTotal`, `stackCount`, `recentBlooms`

**Domain Types:**
- `src/store/transactionStore.ts`: `Transaction` interface (the canonical domain type until a dedicated types file is added)
- `src/constants/categories.ts`: `CategoryId` type
- `src/constants/upiApps.ts`: `UpiAppId` type

## Naming Conventions

**Files:**
- PascalCase for React components: `GardenScreen.tsx`, `BloomRow.tsx`, `PillButton.tsx`
- camelCase for non-component modules: `authStore.ts`, `upiService.ts`, `formatCurrency.ts`
- No index barrel files — import from explicit file paths

**Directories:**
- All lowercase, no hyphens: `constants/`, `screens/`, `store/`, `db/`
- Screen subdirectories named by feature domain: `auth/`, `garden/`, `pay/`, `stack/`, `growth/`, `sanctuary/`, `status/`

**TypeScript:**
- Interfaces for store shapes (prefixed with noun, e.g. `AuthStore`, `TransactionStore`)
- `as const` on static lookup arrays to derive union types (`CategoryId`, `UpiAppId`)
- No enums — use union string literals for `status`, `entry_type`

## Where to Add New Code

**New screen:**
- Implementation: `src/screens/{domain}/{ScreenName}Screen.tsx`
- Register route: `src/navigation/AuthStack.tsx` or `src/navigation/MainTabs.tsx`
- Add param type: `src/navigation/types.ts`

**New reusable component:**
- Stateless UI primitive: `src/components/ui/{ComponentName}.tsx`
- Domain composite: `src/components/{ComponentName}.tsx`

**New store:**
- File: `src/store/{noun}Store.ts`
- Export hook named `use{Noun}Store`

**New service:**
- File: `src/services/{noun}Service.ts`
- Export named functions (no default export)

**New utility (pure function):**
- File: `src/utils/{functionName}.ts`
- Export named function; no imports from `src/store/`, `src/db/`, or `src/services/`

**New database query:**
- Add SQL string constant to `src/db/schema.ts` under `QUERIES`
- Add parameterised query function to `src/db/queries.ts` (planned)

**New design token:**
- Colors: `src/constants/colors.ts`
- Typography / spacing / radius / shadow: `src/constants/typography.ts`

**New hook:**
- File: `src/hooks/use{Name}.ts`
- May import from store and db layers; must not import from screens or navigation

## Special Directories

**`.planning/`:**
- Purpose: GSD planning documents (codebase maps, phase plans)
- Generated: By GSD tooling
- Committed: Yes

**`.claude/`:**
- Purpose: Claude Code agent definitions and GSD command scripts
- Generated: No
- Committed: Yes

**`node_modules/`:**
- Purpose: npm dependencies
- Generated: Yes (via `npm install`)
- Committed: No (in `.gitignore`)

---

*Structure analysis: 2026-04-12*
