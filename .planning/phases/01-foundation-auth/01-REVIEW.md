---
phase: 01-foundation-auth
reviewed: 2026-07-12T00:00:00Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - App.tsx
  - package-lock.json
  - package.json
  - src/hooks/useAppBootstrap.ts
findings:
  critical: 0
  warning: 3
  info: 2
  total: 5
status: issues_found
---

# Phase 01: Code Review Report

**Reviewed:** 2026-07-12T00:00:00Z
**Depth:** standard
**Files Reviewed:** 4
**Status:** issues_found

## Summary

Reviewed the app bootstrap flow (`App.tsx`, `src/hooks/useAppBootstrap.ts`) and dependency manifests (`package.json`, `package-lock.json`). No critical or security issues were found — this is early-stage, offline-only bootstrap code with no external I/O, secrets, or user input. The main findings are correctness gaps in font-loading error handling and a mismatch between the fonts declared in `typography.ts` and the fonts actually loaded by `useAppBootstrap`, both of which will surface as silent UI bugs later. `App.tsx`'s scope for the confirmed 01-01-PLAN placeholder screen is otherwise reasonable and well-commented.

## Warnings

### WR-01: Font-loading errors from `useFonts` are silently discarded

**File:** `src/hooks/useAppBootstrap.ts:21`
**Issue:** `expo-font`'s `useFonts` returns a tuple `[loaded, error]` (confirmed in `node_modules/expo-font/build/FontHooks.d.ts:23`). The hook destructures only the first element:
```ts
const [fontsReady] = useFonts({ ... })
```
If font loading fails (e.g. a corrupt font asset, unsupported format, or platform font-loading failure), `fontsReady` simply never becomes `true` and no `error` is ever surfaced. Since `App.tsx` treats `!ready` as "still loading," the app will render the leaf-spinner screen forever with zero indication of what went wrong — indistinguishable from a slow load. Meanwhile `dbReady`/`error` correctly surface DB init failures via try/catch, so this is an inconsistency in error handling between the two async bootstrap paths.
**Fix:**
```ts
const [fontsReady, fontsError] = useFonts({
  PlayfairDisplay_600SemiBold,
  Nunito_400Regular,
  Nunito_700Bold,
  SpaceMono_400Regular,
})

useEffect(() => {
  if (fontsError) setError(fontsError)
}, [fontsError])
```
And merge `fontsError` into the returned `error` field so `App.tsx`'s existing error branch handles it.

### WR-02: `typography.ts` declares font families that `useAppBootstrap` never loads

**File:** `src/hooks/useAppBootstrap.ts:21-26` (cross-referenced with `src/constants/typography.ts:5-6`)
**Issue:** `fonts.bodyMd` (`'Nunito_500Medium'`) and `fonts.bodySm` (`'Nunito_600SemiBold'`) are exported from `src/constants/typography.ts`, but `useAppBootstrap`'s `useFonts` call only registers `PlayfairDisplay_600SemiBold`, `Nunito_400Regular`, `Nunito_700Bold`, and `SpaceMono_400Regular`. Any component that later sets `fontFamily: fonts.bodyMd` or `fonts.bodySm` will silently fall back to the OS default font instead of throwing — a hard-to-spot visual regression once screens beyond the Phase 01 placeholder start using those tokens.
**Fix:** Either import and register the missing weights in `useAppBootstrap.ts`:
```ts
import { Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold } from '@expo-google-fonts/nunito'
...
useFonts({ ..., Nunito_500Medium, Nunito_600SemiBold })
```
or remove `bodyMd`/`bodySm` from `typography.ts` until they are actually loaded, to keep the two files in sync.

### WR-03: Loading and error screens bypass `SafeAreaProvider`

**File:** `App.tsx:21-38`
**Issue:** The `error` and `!ready` early-return branches render bare `<View style={styles.loading}>` trees with no `SafeAreaProvider`/safe-area insets, while the "ready" tree at line 43-52 is wrapped in `SafeAreaProvider`. On devices with notches/status bars/home indicators, the centered content in the loading/error states is fine (centered content is generally unaffected), but the error `<Text>` in particular is a full message that could grow long and touch the top of the screen on small devices without inset awareness. More importantly this is an inconsistency: the same screen category (full-screen views) has different environment guarantees depending on which branch renders, which will bite as soon as these placeholders are extended with any edge-anchored content (e.g. a retry button pinned to the bottom).
**Fix:** Wrap all three return branches in a shared `SafeAreaProvider` (e.g. at the top of the component or via a small `<Screen>` wrapper) so safe-area behavior is consistent regardless of bootstrap state.

## Info

### IN-01: `@expo/vector-icons` used directly but not declared in `package.json`

**File:** `App.tsx:10`, `package.json:11-39`
**Issue:** `App.tsx` imports `Ionicons` directly from `@expo/vector-icons`, but `package.json` has no direct dependency entry for `@expo/vector-icons`. It currently resolves only because `expo` (`package-lock.json:4386`) pulls it in transitively (`^15.0.3` → resolved `15.1.1`). This works today under npm's hoisting, but is a phantom dependency: a future `expo` version bump could change or drop that transitive requirement and silently break this import with no corresponding `package.json` entry to explain why.
**Fix:** Add `"@expo/vector-icons": "^15.1.1"` (or matching range) to `dependencies` in `package.json` since it's imported directly by application code.

### IN-02: `expo-file-system` and `expo-linking` are declared but unused so far

**File:** `package.json:21,23`
**Issue:** `expo-file-system` and `expo-linking` are listed as dependencies but are not yet imported by any of the reviewed files (or, per the current `src/` tree, anywhere). This is likely intentional pre-provisioning for planned services (`exportService.ts`, `upiService.ts` per the architecture doc), so this is informational only — flagging in case it's accidental scope creep for Phase 01.
**Fix:** No action needed if these are intentionally pre-added for upcoming phases; otherwise remove until the consuming code lands to keep the dependency tree minimal.

---

_Reviewed: 2026-07-12T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
