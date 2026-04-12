# Codebase Concerns

**Analysis Date:** 2026-04-12

## Tech Debt

**App.tsx is a placeholder stub:**
- Issue: `App.tsx` contains only the Expo default boilerplate ("Open up App.tsx to start working on your app!"). Zero production code exists in the entry point. Navigation, font loading, DB init, and auth gating are all planned but not implemented.
- Files: `App.tsx`
- Impact: The app does not function at all. Every planned screen, navigator, and service is absent from the actual file tree despite being documented in PRODUCT.md.
- Fix approach: Replace stub with font loading via `useFonts`, `initDatabase()` call in a `useEffect`, and `RootNavigator` render per PRODUCT.md section 10.

**`spacing.ts` constant file is missing:**
- Issue: PRODUCT.md section 10 lists `src/constants/spacing.ts` as a required file. Spacing and radius values are defined inside `src/constants/typography.ts` instead of a dedicated file. The folder structure documented and the actual structure are inconsistent.
- Files: `src/constants/typography.ts`
- Impact: Any future executor referencing `src/constants/spacing.ts` will get a module-not-found error.
- Fix approach: Extract `spacing`, `radius`, and `shadow` exports from `typography.ts` into a dedicated `src/constants/spacing.ts` file, and update all imports.

**`src/db/queries.ts` file is absent:**
- Issue: PRODUCT.md documents `src/db/queries.ts` as containing all SQL query functions. No such file exists. Query SQL strings are currently split between `src/db/schema.ts` (as `QUERIES` constants) and `src/store/transactionStore.ts` (inline SQL).
- Files: `src/db/schema.ts`, `src/store/transactionStore.ts`
- Impact: The Zustand store directly embeds raw SQL, coupling state management with data access. Maintaining queries in two places increases divergence risk.
- Fix approach: Create `src/db/queries.ts` with typed async query functions wrapping `getDb()`, and remove inline SQL from the store layer.

**Entire `src/services/`, `src/navigation/`, `src/screens/`, `src/components/`, `src/hooks/`, `src/utils/` directories do not exist:**
- Issue: The full planned directory tree from PRODUCT.md section 10 is missing. Only `src/constants/`, `src/db/`, and `src/store/` exist.
- Files: `src/` (directory)
- Impact: This is a pre-build codebase. All screen, service, navigation, and component code is yet to be written. No user-facing functionality is present.
- Fix approach: Build per the weekly schedule in PRODUCT.md section 13.

**`settingsStore.ts` is not implemented:**
- Issue: PRODUCT.md documents `src/store/settingsStore.ts` with `darkMode`, reminder times, and `userName` state. The file does not exist.
- Files: `src/store/` (directory)
- Impact: Any screen referencing settings state will crash immediately.
- Fix approach: Create `src/store/settingsStore.ts` per the documented interface before building Sanctuary or notification screens.

**SQL string interpolation in `QUERIES.gardenTotalForMonth`:**
- Issue: The `gardenTotalForMonth` query in `src/db/schema.ts` builds its WHERE clause by directly interpolating the `yearMonth` parameter into the template literal string rather than using a parameterised query.
- Files: `src/db/schema.ts` (line 41–45)
- Impact: While `yearMonth` is generated internally from `new Date()` in `transactionStore.ts` and not user-supplied, the pattern is inconsistent with the parameterised approach used in `transactionStore.ts` (line 52) for the same logical query. The `QUERIES` object version is effectively a duplicate dead-code path since the store uses its own inline parameterised version.
- Fix approach: Remove the `gardenTotalForMonth` function from `QUERIES` or convert it to use `?` binding. Consolidate to a single query source once `queries.ts` is created.

**Duplicate query definitions:**
- Issue: The same three queries (gardenTotal, stackCount, recentBlooms) are defined twice — once as constants in `src/db/schema.ts` under `QUERIES`, and again as inline SQL strings inside `src/store/transactionStore.ts`.
- Files: `src/db/schema.ts` (lines 40–74), `src/store/transactionStore.ts` (lines 47–71)
- Impact: Any query change must be made in two places. The `QUERIES` constants are currently unused dead code.
- Fix approach: When `src/db/queries.ts` is created, delete `QUERIES` from `schema.ts` and reference functions from `queries.ts` in the store.

**No migration strategy for schema changes:**
- Issue: `initDatabase()` runs `ALL_MIGRATIONS` unconditionally using `CREATE TABLE IF NOT EXISTS`, which is safe for initial creation but provides no mechanism to apply additive migrations (new columns, new tables) to existing installations without data loss.
- Files: `src/db/database.ts`, `src/db/schema.ts`
- Impact: When the schema needs to evolve post-launch (e.g., adding a `budget` table or a `merchant` column), there is no upgrade path. Users upgrading from an older app version will not receive new columns.
- Fix approach: Replace the flat `ALL_MIGRATIONS` array with a versioned migration runner that reads `schema_version` and applies only pending migrations in sequence.

**`schema_version` table has no UNIQUE or PRIMARY KEY constraint:**
- Issue: The `schema_version` table is defined as `CREATE TABLE IF NOT EXISTS schema_version (version INTEGER)` with no constraint. Multiple rows can be inserted.
- Files: `src/db/schema.ts` (lines 6–10)
- Impact: If `initDatabase()` is called more than once (e.g., due to a race condition or future refactor), duplicate version rows accumulate. The `getFirstAsync` read still works but the table becomes inconsistent.
- Fix approach: Change to `version INTEGER PRIMARY KEY` or add a `UNIQUE` constraint. Alternatively, use `REPLACE INTO` instead of `INSERT INTO`.

**`expo-barcode-scanner` is deprecated:**
- Issue: `expo-barcode-scanner` (version `^13.0.1`) is listed as a dependency in `package.json`. This package was deprecated in Expo SDK 51 in favour of `expo-camera`'s built-in barcode scanning. Expo SDK 54 is in use.
- Files: `package.json` (line 13)
- Impact: The deprecated package may be removed in a future Expo SDK version, breaking QR scan functionality on Pay Bridge. It also increases bundle size since `expo-camera` is already a dependency.
- Fix approach: Remove `expo-barcode-scanner` and implement QR scanning using `expo-camera`'s `useCameraPermissions` and `CameraView` with `onBarcodeScanned` prop.

**`@types/uuid` is not installed:**
- Issue: PRODUCT.md section 12 lists `@types/uuid` as a required devDependency. It is absent from `package.json`. The `uuid` package (v13) includes its own bundled types from v9+, so this may be harmless, but the documented setup instructions are wrong.
- Files: `package.json`
- Impact: Low — uuid v13 ships its own `.d.ts` files. No install needed, but documentation is misleading.
- Fix approach: Remove the `@types/uuid` install instruction from PRODUCT.md.

**`@expo-google-fonts` packages are not installed:**
- Issue: PRODUCT.md section 12 lists `@expo-google-fonts/nunito` and `@expo-google-fonts/space-mono` as required installs. Neither appears in `package.json`. `PlayfairDisplay` is listed as a local asset in `assets/fonts/` but only `assets/icon.png`, `adaptive-icon.png`, `favicon.png`, and `splash-icon.png` are present — no `fonts/` subdirectory exists.
- Files: `package.json`, `assets/` (directory)
- Impact: Font loading in `App.tsx` (once implemented) will fail at runtime. Playfair Display will be missing entirely. All text using `fonts.display`, `fonts.body`, or `fonts.mono` will fall back to system fonts, breaking the design system.
- Fix approach: Run `npx expo install @expo-google-fonts/nunito @expo-google-fonts/space-mono` and add `assets/fonts/PlayfairDisplay-SemiBold.ttf`.

## Security Considerations

**PIN storage location not enforced at code level:**
- Risk: PRODUCT.md rule #9 states PIN must be stored only in `expo-secure-store`, never in SQLite or AsyncStorage. This rule is documented but there is no code yet to enforce it. When `PinSetupScreen` is built, a developer could accidentally write the PIN to SQLite.
- Files: `src/store/authStore.ts`, (future) `src/screens/auth/PinSetupScreen.tsx`
- Current mitigation: `authStore.ts` holds no PIN value — only booleans. The store is correctly scoped.
- Recommendations: When `PinSetupScreen` is implemented, access `expo-secure-store` only through a dedicated `src/services/pinService.ts` wrapper (never directly from screen components) to make accidental SQLite writes structurally impossible.

**`userInterfaceStyle` is hardcoded to `"light"` in app.json:**
- Risk: Dark mode is a planned feature (documented in `SettingsStore.darkMode`). With `userInterfaceStyle: "light"` in `app.json`, the OS-level dark mode preference is ignored. Dark mode must be handled entirely in-app.
- Files: `app.json` (line 8)
- Current mitigation: `colors.ts` defines `bgDark` and `surfaceDark` tokens, indicating dark mode is planned.
- Recommendations: Change to `"userInterfaceStyle": "automatic"` when dark mode is implemented, or ensure all theme switching is handled via the `darkMode` store flag without relying on system appearance.

**No input validation code exists yet:**
- Risk: UPI ID validation (`src/utils/upiValidator.ts`) and amount validation for Pay Bridge are documented but not yet implemented. When these screens are built, missing validation could allow malformed UPI IDs or zero/negative amounts to be written to SQLite and trigger invalid deep links.
- Files: (future) `src/utils/upiValidator.ts`, (future) `src/screens/pay/PayBridgeScreen.tsx`
- Current mitigation: None — code does not exist yet.
- Recommendations: Implement `upiValidator.ts` before `PayBridgeScreen.tsx`. UPI ID regex: `/^[a-zA-Z0-9._-]+@[a-zA-Z]{3,}$/`.

## Performance Bottlenecks

**No database indexes defined:**
- Problem: The `transactions` table has no indexes beyond the `id` PRIMARY KEY. Queries filter on `status`, `entry_type`, `in_stack`, and `created_at` — none of which are indexed.
- Files: `src/db/schema.ts`
- Cause: Indexes were not included in the initial schema.
- Improvement path: Add `CREATE INDEX IF NOT EXISTS` statements to `ALL_MIGRATIONS` for `(status, created_at)`, `(entry_type, status)`, and `(in_stack)`. These cover all four history filter queries and the Stack badge count.

**`promoteStaleToStack` is designed to run every 60 seconds but no timer exists:**
- Problem: The stale-processing promotion query is documented in `QUERIES` and PRODUCT.md, but `src/hooks/useBackgroundTimer.ts` does not exist. There is no scheduled runner.
- Files: `src/db/schema.ts` (line 60–67), (missing) `src/hooks/useBackgroundTimer.ts`
- Cause: Hook not yet implemented.
- Improvement path: Implement `useBackgroundTimer.ts` using `setInterval` in a `useEffect` with proper cleanup. Note: React Native `setInterval` is throttled when the app is backgrounded — use `AppState` change events as a secondary trigger for accuracy.

**`recentBlooms` loads `SELECT *` with no column restriction:**
- Problem: `refreshRecentBlooms` fetches all columns from the transactions table. For the Garden home screen use case (showing 3 rows with icon, payee, amount, status), this fetches unused columns like `upi_response_code`, `tx_ref_id`, and `note`.
- Files: `src/store/transactionStore.ts` (lines 65–72)
- Cause: `SELECT *` used for convenience.
- Improvement path: Low priority for MVP (small dataset), but when `queries.ts` is created, prefer explicit column selection for read-heavy queries.

## Fragile Areas

**`getDb()` throws synchronously if called before `initDatabase()`:**
- Files: `src/db/database.ts` (lines 11–16)
- Why fragile: Any store method called before the database is initialised (e.g., during a React render triggered before the `useEffect` that calls `initDatabase()` completes) will throw an unhandled error. There is no loading guard or async queue.
- Safe modification: Wrap `initDatabase()` completion in a promise and block store refresh calls until resolution. Alternatively, gate the `RootNavigator` render behind a `dbReady` state boolean in the app root.
- Test coverage: No tests exist.

**`authStore` biometric state is in-memory only:**
- Files: `src/store/authStore.ts`
- Why fragile: `biometricEnabled` is a Zustand in-memory boolean with no persistence. On app restart, it resets to `false`. The actual biometric preference must be read from `expo-secure-store` or a settings store on each launch. If `PinUnlockScreen` reads `biometricEnabled` from the store without re-hydrating from SecureStore first, biometric unlock will silently not trigger.
- Safe modification: When implementing `PinUnlockScreen`, always read biometric preference from `expo-secure-store` (or the future `settingsStore` backed by SecureStore) rather than `authStore.biometricEnabled`.
- Test coverage: No tests exist.

**No error boundaries or crash reporting:**
- Files: `App.tsx`, all future screen files
- Why fragile: There is no React error boundary wrapping the navigator. Any unhandled throw in a render function will produce a white screen with no recovery path.
- Safe modification: Wrap `RootNavigator` in an `ErrorBoundary` component before adding screens.
- Test coverage: None.

## Scaling Limits

**Single SQLite file, no pagination:**
- Current capacity: SQLite on-device, effectively unlimited for personal finance data.
- Limit: History queries (`historyAll`, etc.) use `SELECT * ... ORDER BY created_at DESC` with no `LIMIT` or pagination. After 1,000+ transactions, the History screen list render will become noticeably slow on low-end Android devices.
- Scaling path: Add cursor-based pagination (keyset pagination on `created_at`) to history queries when implementing `HistoryScreen`. Use `FlatList` with `onEndReached` for incremental loading.

## Dependencies at Risk

**`expo-barcode-scanner` (deprecated):**
- Risk: Deprecated since Expo SDK 51, not receiving new features, likely to be removed in SDK 55 or 56.
- Impact: QR scan on Pay Bridge will break on Expo SDK upgrade.
- Migration plan: Use `expo-camera`'s `onBarcodeScanned` (already a dependency) before any SDK upgrade.

**`react-native-reanimated` v4:**
- Risk: Reanimated v4 is a significant rewrite with breaking API changes from v3. Community libraries (e.g., `react-native-gesture-handler` swipe interactions for StackCard) may not yet be compatible with v4's new animation model.
- Impact: `StackCard.tsx` swipe gestures (planned for The Stack screen) may require workarounds.
- Migration plan: Verify `react-native-gesture-handler` compatibility with Reanimated v4 before implementing `StackCard.tsx`.

## Missing Critical Features

**No `src/services/` layer:**
- Problem: `upiService.ts` (deep link builder), `notificationService.ts`, and `exportService.ts` are all absent. These are required for Pay Bridge, reminders, and data export — three core user-facing features.
- Blocks: Pay Bridge screen cannot fire UPI intents. Notifications cannot be scheduled. CSV export cannot be generated.

**No navigation layer:**
- Problem: `src/navigation/RootNavigator.tsx`, `AuthStack.tsx`, `MainTabs.tsx` do not exist. The app renders only the placeholder `App.tsx` stub.
- Blocks: All screens. Nothing is navigable.

**No screens exist:**
- Problem: The entire `src/screens/` directory is absent. All 12 screens documented in PRODUCT.md are unbuilt.
- Blocks: All user-facing functionality.

## Test Coverage Gaps

**Zero test infrastructure:**
- What's not tested: Everything. No test runner is configured (`jest`, `vitest`, or otherwise). No test files exist anywhere in the project.
- Files: Entire `src/` directory
- Risk: Any future code change has no safety net. DB migrations, UPI validation, and currency formatting utilities are particularly risky to ship untested.
- Priority: High — add Jest + `@testing-library/react-native` before implementing business logic utilities (`formatCurrency.ts`, `upiValidator.ts`, `uuid.ts`) which are pure functions and trivially testable.

---

*Concerns audit: 2026-04-12*
