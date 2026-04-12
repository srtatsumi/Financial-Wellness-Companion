# Project Research Summary

**Project:** Financial Wellness Companion (fwc)
**Domain:** UPI payment initiator + manual expense tracker -- India, local-only, privacy-first
**Researched:** 2026-04-12
**Confidence:** HIGH (stack, features, pitfalls); MEDIUM (architecture internals, UPI callback reliability)

## Executive Summary

Financial Wellness Companion is a calm-positioned, privacy-first mobile finance app for Indian users. It combines UPI payment initiation (via upi:// deep link) with local expense tracking, category analytics, and a unique stuck payment triage mechanism called The Stack. The correct technical approach is to build entirely within Expo Managed Workflow SDK 54 / React Native 0.81 New Architecture -- no ejecting, no native module additions beyond the single expo-file-system install. Every required capability (biometrics, UPI deep linking, gesture animations, SVG charts, local notifications, CSV export, dark mode) is achievable with libraries already installed or trivially available via npx expo install. The recommended architecture is a strict layered model: SQLite as source of truth, a queries.ts data layer, Zustand stores holding only small aggregates, services mediating business logic, and screens that never touch SQLite directly.

The central product risk is not technical -- it is UPI callback unreliability. Android UPI apps do not return structured payment results consistently across devices and OEMs. The mitigation is already baked into the product design: save-before-fire (write status=processing to SQLite before Linking.openURL), treat the callback URL as advisory, and use AppState change + 5-minute background promotion as the safety net. The implementation risks are in execution: biometric preference not persisted across restarts, the database not being gated behind a dbReady flag, a missing versioned migration runner, and userInterfaceStyle locked to light blocking dark mode. These are pre-identified and preventable.

The feature scope defined in PRODUCT.md is well-calibrated. No additions are recommended for v1. The Stack (stuck payment triage) and the save-before-fire + confirmed-only totals philosophy are genuine differentiators -- no competing consumer app addresses UPI processing limbo explicitly. The calm visual language (garden metaphor, no red unless something is actually wrong, notifications as invitations not surveillance) is a coherent product identity. Build the core payment and triage loop first; analytics, notifications, and settings are amplifiers that only work once the data exists.

---

## Key Findings

### Recommended Stack

The existing dependency set covers all v1 requirements. The only net-new install is expo-file-system for CSV export. All libraries are New Architecture-compatible and Expo Managed Workflow-safe. Third-party swipe card decks, charting libraries, theming frameworks, and notification libraries are explicitly out of scope -- they either break on New Architecture or require ejecting.

**Core technologies:**
- expo-local-authentication ~17.0.8: biometric + PIN unlock -- only viable option in Managed Workflow; already installed
- expo-linking (bundled): UPI upi:// deep link fire -- no library needed; Linking.openURL is the correct primitive
- react-native-reanimated ^4.3.0 + react-native-gesture-handler ^2.31.1: swipeable Stack cards -- use Gesture.Pan() declarative API (New Arch required); already installed
- react-native-svg ^15.15.4: bubble chart (custom sqrt-scaled circle packing) -- no charting library needed; already installed
- expo-notifications ~0.32.16: local daily + weekly reminders -- already installed; New Arch compatible
- expo-file-system ~18.0.x + expo-sharing ~14.0.8: CSV export -- one install needed; standard Expo pattern
- RN useColorScheme + Zustand settingsStore: dark mode -- design token maps, no theming library

**Critical version requirement:** All libraries must use the RNGH v2 declarative gesture API (Gesture.Pan()), not the legacy PanGestureHandler component. Mixing APIs across New Architecture causes silent gesture failures.

**Libraries to never install:** react-native-biometrics, react-native-deck-swiper, victory-native, react-native-chart-kit, @notifee/react-native, tamagui, nativewind, styled-components. All are incompatible with Managed Workflow, New Architecture, or both.

See .planning/research/STACK.md for full implementation patterns and code samples.

---

### Expected Features

**Must have (table stakes):**
- Send UPI payment with UPI ID + amount (Pay Bridge screen)
- UPI app selector grid (GPay, PhonePe, Paytm, BHIM, Amazon Pay, Mobikwik)
- Payment confirmation screen with honest Payment Recorded copy (not Successful)
- Transaction history with filter tabs (All / UPI / Cash / Failed)
- Manual cash entry with backdate support (30 days)
- Category tagging per transaction (8 categories)
- Monthly confirmed-only spending total (Garden screen)
- Local PIN + biometric auth gate
- Transaction detail view with editable note and category
- Spending by category breakdown (Growth screen)
- Designed empty states (not blank screens that read as loading failures)
- Privacy disclosure in onboarding

**Should have (differentiators):**
- The Stack: swipeable triage for stuck/ambiguous UPI payments -- the primary differentiator; no competitor addresses this
- Save-before-fire architecture: zero data loss on crash mid-payment
- Confirmed-only Garden total: never inflated by processing transactions
- EOD Cash Reminder + Stack Reminder + Weekly Bloom notifications (opt-in, user-configured time)
- CSV export: data portability as a trust signal
- Bubble chart with sqrt-scaled packed circles: reinforces the organic/garden aesthetic
- Month navigator in Growth screen
- Calm visual language (sage/mustard/terracotta, no red for non-errors, botanical metaphors)

**Defer to v2+:**
- QR code scanning (expo-camera is the implementation path when built)
- Multiple UPI profiles
- Social features or bill splits (breaks local-only guarantee)
- Web support
- Real-time bank balance display (requires banking API; destroys local-only principle)

**Anti-features (never build):**
- SMS_READ permission -- privacy violation, Play Store risk
- Auto-categorization via ML -- false positives erode data trust
- Spending scores or grades -- antithetical to calm positioning
- Unsolicited push notification spam
- Required account creation
- Analytics SDK (no analytics in v1)

See .planning/research/FEATURES.md for full feature dependency graph and calm finance framing.

---

### Architecture Approach

The recommended architecture is a strict dependency hierarchy: SQLite (source of truth) -> queries.ts (all parameterised SQL, no SQL anywhere else) -> services (upiService, exportService, notificationService) and Zustand stores (aggregates: Garden total, Stack count, recent blooms) -> hooks (read stores only, never SQLite directly) -> screens and components. Full-list screens (History, Growth) query queries.ts directly because their datasets are paginated and too large to cache in Zustand. Auth state is session-only Zustand; PIN hash and preferences live exclusively in expo-secure-store. The background timer (useBackgroundTimer) mounts once in MainTabs.tsx -- never in individual screens -- using AppState change as the primary trigger and setInterval as secondary.

**Major components:**
1. RootNavigator -- reads authStore.isAuthenticated only; swaps AuthStack / MainTabs declaratively (no navigation.navigate after auth)
2. src/db/queries.ts -- all parameterised SQL; highest-leverage file in the codebase; everything else depends on it
3. upiService.ts -- save-before-fire -> build URI -> register listener -> Linking.openURL -> AppState fallback -> parse callback
4. useBackgroundTimer hook -- mounted once in MainTabs; promotes stale processing records to in_stack=1 via AppState + interval
5. notificationService.ts -- three notification types; named identifiers for cancel-and-reschedule pattern
6. exportService.ts -- sync SQLite read -> in-memory CSV string -> FileSystem.cacheDirectory write -> expo-sharing
7. Shared UI components: PinDots, CategoryChip, BloomRow, StackCard, BubbleChart, Card, PillButton, StatusDot, Toggle

**Key patterns:**
- One NavigationContainer at the root -- never nested
- GestureHandlerRootView wraps entire app in App.tsx -- never individual screens
- dbReady gate in App.tsx -- renders splash until both DB init and font loading complete
- Keyset pagination on History screen from the start: WHERE created_at < :cursor LIMIT 50
- All notification scheduling uses named identifiers -- cancel before rescheduling

See .planning/research/ARCHITECTURE.md for full data flow diagram, build order table, and anti-pattern catalog.

---

### Critical Pitfalls

1. **UPI callback is advisory, not authoritative** -- Save status=processing to SQLite BEFORE Linking.openURL. Parse the returning URL as a hint only. If no callback arrives, AppState + 5-minute timer promote the record to The Stack. Physical Android device required -- emulators cannot handle upi:// intents.

2. **biometricEnabled Zustand boolean resets on every app restart** -- Never read authStore.biometricEnabled to decide whether to prompt biometrics. Read from expo-secure-store on PinUnlockScreen mount. Hydrate all preferences from SecureStore before rendering RootNavigator.

3. **getDb() throws before initDatabase() completes** -- Gate RootNavigator behind a dbReady boolean. Gate font rendering behind fontsLoaded. Return a splash screen until both are true.

4. **No versioned migration runner before v1 launch** -- CREATE TABLE IF NOT EXISTS blocks all post-launch schema changes. Implement a schema_version-based migration runner before shipping.

5. **userInterfaceStyle: light blocks dark mode system detection** -- Change to automatic in app.json when implementing dark mode. On iOS, useColorScheme() returns light unconditionally when forced, making follow-system toggle impossible.

**Additional high-priority pitfalls:**
- expo-barcode-scanner v13 is deprecated -- use expo-camera + CameraView + onBarcodeScanned for any QR work
- Android 13+ requires POST_NOTIFICATIONS runtime permission -- request during onboarding, not lazily
- Android 13+ SCHEDULE_EXACT_ALARM -- declare in app.json permissions; accept +/-15 minute variance in UX copy
- GestureHandlerRootView must be the outermost wrapper in App.tsx -- not inside any navigator
- EAS keystore must be backed up immediately after first Android build -- loss is permanent Play Store lock-out
- @expo-google-fonts/nunito and @expo-google-fonts/space-mono not installed -- install before any UI work
- iOS: add expo-local-authentication plugin with faceIDPermission in app.json before first iOS build
- History screen: implement keyset pagination from the start -- unbounded SELECT degrades on 500+ rows

See .planning/research/PITFALLS.md for the full 22-pitfall catalog with phase-specific warning table.

---

## Implications for Roadmap

Based on the feature dependency graph, architecture layer dependencies, and pitfall phase-mapping, the following phase structure is recommended:

### Phase 1: Foundation + Auth
**Rationale:** Every subsequent screen depends on the database layer, utility functions, navigation shell, shared UI components, and the auth gate.
**Delivers:** Working app skeleton with onboarding, PIN setup, PIN unlock with biometric prompt, and navigation to stub main tabs
**Addresses:** Table stakes -- auth gate (trust requirement)
**Stack:** expo-local-authentication, expo-secure-store, React Navigation conditional navigator pattern
**Pitfalls to avoid:** Missing Google Fonts install, biometricEnabled not persisted (Pitfall 9), getDb() throwing before init (Pitfall 10), missing FaceID entitlement (Pitfall 7)
**Build order:** utils/ pure functions -> db/queries.ts -> navigation shell -> shared UI components -> auth screens

### Phase 2: Pay Bridge + UPI Flow
**Rationale:** The core utility of the app. The Stack depends on processing records that only exist after Pay Bridge is built. Highest technical risk phase.
**Delivers:** Full UPI payment initiation flow -- app selector, UPI deep link fire, save-before-fire, Status screen with Payment Recorded framing, callback parsing
**Addresses:** Table stakes -- UPI payment initiation, payment confirmation; differentiators -- save-before-fire, honest status handling
**Stack:** expo-linking, upiService.ts, UPI response code mapping, AppState listener
**Pitfalls to avoid:** Callback treated as authoritative (Pitfall 1), UPI intent before SQLite write, expo-barcode-scanner for QR (Pitfall 2), emulator testing (Pitfall 14), Android 11+ package visibility (Pitfall 15)
**Research flag:** Physical device testing sprint required; UPI callback behavior is device and OEM-specific

### Phase 3: Cash Entry + The Stack
**Rationale:** Cash Entry completes the whole wallet picture. The Stack is the primary differentiator and validates the core product hypothesis. Both depend on Phase 2 transaction records.
**Delivers:** Manual cash entry with backdate support; swipeable stuck-payment triage with resolve/dismiss gestures; Stack tab badge
**Addresses:** Table stakes -- manual cash entry, category tagging; differentiators -- The Stack uniqueness, confirmed-only totals
**Stack:** react-native-reanimated ^4.3.0 + react-native-gesture-handler ^2.31.1, Gesture.Pan() declarative API
**Pitfalls to avoid:** Gesture handler root not at App.tsx (Pitfall 21), Reanimated v4 / RNGH version mismatch (Pitfall 8), multiple useBackgroundTimer instances

### Phase 4: Garden + History + Transaction Detail
**Rationale:** These screens transform raw transactions into user-legible feedback. Garden total is the primary visible success metric. History answers the number-one post-payment question.
**Delivers:** Garden home screen with confirmed-only monthly total and recent blooms; paginated transaction history; transaction detail with editable note and category
**Addresses:** Table stakes -- monthly spending total, transaction history, filter by type, transaction detail, edit note/category; all empty state designs
**Architecture:** BloomRow, StatusDot shared components; keyset pagination on History from day one
**Pitfalls to avoid:** No pagination on History (Pitfall 19 -- implement keyset cursor pattern from the start)

### Phase 5: Background Timer + Notifications
**Rationale:** The background timer makes The Stack self-maintaining. Notifications are the retention mechanism. Both are amplifiers that only matter once data exists from Phases 2-4.
**Delivers:** useBackgroundTimer hook (AppState primary, setInterval secondary); 5-minute processing-to-Stack promotion; EOD Cash Reminder, Stack Reminder, Weekly Bloom notifications; notification deep linking
**Addresses:** Differentiators -- EOD Cash Reminder, Stack Reminder, Weekly Bloom; The Stack auto-escalation
**Stack:** expo-notifications ~0.32.16, AppState, setInterval
**Pitfalls to avoid:** setInterval throttled in background (Pitfall 13), expo-background-fetch for sub-5-min intervals, POST_NOTIFICATIONS not requested during onboarding (Pitfall 6), SCHEDULE_EXACT_ALARM not declared (Pitfall 5)
**Research flag:** Notification permission denial recovery UX needs explicit design before implementation

### Phase 6: Growth Screen + CSV Export
**Rationale:** Growth provides the insight layer that makes expense tracking meaningful. CSV export closes the data portability loop. Both depend on accumulated transaction data.
**Delivers:** Growth screen with bubble chart (sqrt-scaled packed circles), spending breakdown by category, month navigator; CSV export via share sheet
**Addresses:** Table stakes -- spending by category breakdown; differentiators -- bubble chart aesthetic, month navigator, CSV export
**Stack:** react-native-svg custom circle packing implementation, expo-file-system + expo-sharing

### Phase 7: Sanctuary + Dark Mode + Polish
**Rationale:** Settings and theming are polish -- they only matter once core flows are stable. Dark mode requires changing userInterfaceStyle to automatic in app.json.
**Delivers:** Sanctuary screen with reminder toggles, time pickers, dark mode toggle (system/light/dark), biometric toggle; full dark mode token system across all screens
**Addresses:** System dark mode preference respected; notification opt-in with time picker
**Stack:** useColorScheme, Zustand settingsStore, design token maps (LightTokens / DarkTokens)
**Pitfalls to avoid:** userInterfaceStyle: light blocking OS theme detection (Pitfall 11 -- change to automatic at start of this phase)

### Phase 8: Pre-Launch + EAS Build
**Rationale:** Schema migration runner, EAS keystore backup, Play Store compliance, and end-to-end real-device testing are launch gates, not features.
**Delivers:** Versioned migration runner; EAS Android + iOS build artifacts; keystore backup; package queries declarations for UPI app detection; Play Store compliance check
**Pitfalls to avoid:** No migration runner (Pitfall 3), keystore loss (Pitfall 4), missing Android 11+ package visibility (Pitfall 15)
**Research flag:** Play Store financial app policy verification required; iOS needs explicit UPI-not-supported handling

---

### Phase Ordering Rationale

- queries.ts is the highest-leverage file; building it first means every subsequent phase has a tested data layer to call into
- Pay Bridge must precede The Stack -- The Stack only works if processing transaction records exist
- Data accumulation phases (2-4) must precede the analytics phase (6) to have meaningful data to visualize
- Dark mode deferred until Phase 7 because the userInterfaceStyle change forces a full EAS rebuild; do it once when UI is stable
- Migration runner before launch -- adding it after requires a patch release and in-the-field migration

---

### Research Flags

Phases needing deeper research or additional design during planning:
- **Phase 2 (UPI callback):** Behavior is device and OEM-specific. Plan a dedicated physical-device testing sprint with at least 2 OEMs (Samsung + Xiaomi/Oppo). Build a __DEV__ mock path for development.
- **Phase 5 (Notifications -- permission denial recovery):** The Sanctuary screen must show an explanation with an OS Settings deep link when POST_NOTIFICATIONS is denied. This flow needs explicit UX wireframing.
- **Phase 8 (Play Store review):** Play Store financial app policies change frequently. Training data cutoff is August 2025; verify current requirements.

Phases with well-documented patterns (standard implementation, skip deep research):
- **Phase 1 (Auth):** React Navigation conditional navigator swap is the official documented pattern, unchanged since v5. High confidence.
- **Phase 3 (Gesture swipe):** Gesture.Pan() with Reanimated useSharedValue + useAnimatedStyle is the confirmed New Architecture-compatible pattern.
- **Phase 6 (CSV export):** expo-file-system + expo-sharing is the standard Expo export pattern. High confidence, no additional research needed.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All libraries within Expo SDK 54 / RN 0.81 release window. New Architecture compatibility verified. Only one new install needed. |
| Features | HIGH | Table stakes based on established Indian UPI/fintech patterns as of Aug 2025. Differentiator confidence high for The Stack uniqueness. Bubble chart aesthetic is subjective (MEDIUM). |
| Architecture | MEDIUM-HIGH | Auth gate and notification patterns HIGH (officially documented). SQLite sync API method names need verification. UPI callback reliability MEDIUM-LOW (device-specific). |
| Pitfalls | HIGH | Critical pitfalls based on stable behaviors consistent across multiple major versions. Play Store policy items are MEDIUM (verify before submission). |

**Overall confidence:** HIGH for implementation decisions; MEDIUM for UPI callback reliability and Play Store compliance specifics.

### Gaps to Address

- **iOS UPI support:** UPI deep links (upi://) do not work on iOS. The Pay Bridge screen needs an explicit not-supported code path. Decision needed: iOS shows QR-only path, or iOS is Android-only for v1.
- **UPI callback URL format variability:** GPay, PhonePe, and Paytm return different (or no) callback URL formats. Validate parseUpiCallback against actual callbacks during physical device testing.
- **SQLite sync API exact method names:** db.runSync, db.getFirstSync, db.getAllSync -- verify exact names against the installed expo-sqlite version before building queries.ts.
- **Walnut / Money Manager current feature parity:** WebSearch unavailable during research. Validate current app store listings before launch.
- **Play Store financial app policy currency:** Training data cutoff August 2025. Verify current policy requirements for UPI intent-declaring apps before submission.

---

## Sources

### Primary (HIGH confidence)
- PRODUCT.md (PRD v4.0 Final, March 2026) -- product scope, feature spec, UPI response codes, design system
- PROJECT.md -- constraints, platform requirements, testing mandates
- CONCERNS.md -- existing codebase issues flagged during project setup
- Training knowledge: Expo SDK 54 / React Native 0.81 New Architecture library compatibility (Aug 2025 cutoff)
- Training knowledge: React Navigation v7 auth flow (conditional navigator pattern -- stable since v5)
- Training knowledge: NPCI UPI deep link specification and Android Intent patterns
- Training knowledge: expo-notifications SDK 53/54 scheduling API

### Secondary (MEDIUM confidence)
- Training knowledge: expo-sqlite New Architecture sync API method names -- verify against installed package
- Training knowledge: expo-background-fetch minimum interval (iOS 15 min OS-enforced) -- verify in SDK 54 changelog
- Training knowledge: Indian fintech app category analysis (GPay, PhonePe, Paytm, Walnut, Money Manager)

### Tertiary (LOW confidence -- validate before implementation)
- Training knowledge: expo-secure-store 2KB per-key size limit -- may have changed in SDK 54
- Training knowledge: Reanimated v4 backward compatibility with v3 API -- v4 was in active development at training cutoff
- Training knowledge: Play Store financial app policy for UPI intent handling -- policies change frequently
- Training knowledge: iOS UPI deep link behavior -- limited documentation, highly variable

---
*Research completed: 2026-04-12*
*Ready for roadmap: yes*
