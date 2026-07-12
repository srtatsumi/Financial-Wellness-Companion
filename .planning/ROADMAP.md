# Roadmap: Financial Wellness Companion

## Overview

Eight phases take the app from foundation to Play Store. Week 1 is already complete — constants, DB schema, and Zustand stores exist. Phases 1–3 build the core payment and triage loop (auth gate → UPI payment → The Stack). Phases 4–6 transform raw transaction data into visible feedback (Garden, History, Growth). Phase 7 adds personalisation and dark mode. Phase 8 is the launch gate — migration runner, EAS builds, and store submission.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Foundation + Auth** - Navigation shell, shared UI components, onboarding, PIN setup, and PIN unlock with biometrics
- [ ] **Phase 2: Pay Bridge + UPI Flow** - UPI payment initiation, save-before-fire write, callback parsing, and Status screen
- [ ] **Phase 3: Cash Entry + The Stack** - Manual cash logging, stuck-payment swipeable triage, and background promotion timer
- [ ] **Phase 4: Garden + History** - Confirmed-only monthly total, Recent Blooms, paginated transaction history, and Transaction Detail
- [ ] **Phase 5: Notifications** - EOD Cash Reminder, EOD Stack Reminder, Weekly Bloom, and Android 13+ permission handling
- [ ] **Phase 6: Growth + CSV Export** - Bubble chart analytics, month navigator, spending breakdown, and CSV export
- [ ] **Phase 7: Sanctuary + Dark Mode** - Settings screen, reminder time pickers, biometric toggle, and full dark token system
- [ ] **Phase 8: Pre-Launch + EAS Build** - Migration runner, EAS Android + iOS builds, and Play Store compliance

## Phase Details

### Phase 1: Foundation + Auth
**Goal**: Users can open the app, complete onboarding, set a PIN, and unlock with biometric or PIN on every subsequent launch
**Depends on**: Nothing (Week 1 foundation already exists — constants, DB schema, Zustand stores)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, AUTH-08, AUTH-09
**Success Criteria** (what must be TRUE):
  1. First-time user sees 3-slide onboarding carousel with privacy messaging; notification permission is requested on Slide 3
  2. User can set a 6-digit PIN with a confirm step; biometric enrollment prompt appears after PIN is saved
  3. On every subsequent launch, the PIN Unlock screen appears and the biometric prompt fires automatically
  4. Entering the correct PIN or successful biometric auth navigates the user into the main tabs — unauthenticated state never reaches MainTabs
  5. "Log Out" in Sanctuary returns the user to PIN Unlock on next open without deleting PIN or transaction data
**Plans**: 7 plans
Plans:
- [x] 01-01-PLAN.md — Bootstrap fonts + DB gate (already executed)
- [x] 01-02-PLAN.md — Foundation: auth services + PIN/UI primitives + navigation contracts (AUTH-09)
- [x] 01-03-PLAN.md — Onboarding 3-slide carousel + notification permission (AUTH-01)
- [x] 01-04-PLAN.md — PIN Setup + Confirm with secure-store persistence (AUTH-02)
- [x] 01-05-PLAN.md — Biometric Enroll + PIN Unlock with fallback (AUTH-03/04/05/06)
- [x] 01-06-PLAN.md — Sanctuary Log Out stub + tab placeholders (AUTH-08)
- [x] 01-07-PLAN.md — Navigation shell: RootNavigator/AuthStack/MainTabs + App.tsx wiring (AUTH-07)
**UI hint**: yes

### Phase 2: Pay Bridge + UPI Flow
**Goal**: Users can initiate a UPI payment, have it saved before the intent fires, and see an honest "Payment Recorded" confirmation screen
**Depends on**: Phase 1
**Requirements**: PAY-01, PAY-02, PAY-03, PAY-04, PAY-05, PAY-06, PAY-07, PAY-08, PAY-09, PAY-10
**Success Criteria** (what must be TRUE):
  1. User can enter an amount and UPI ID; the app grid becomes tappable only after UPI ID format passes validation
  2. Tapping a UPI app tile writes `status='processing'` to SQLite, then fires the `upi://pay` deep link — the write always happens first
  3. After returning from the UPI app, user sees a "Payment Recorded" screen (never "Payment Successful") with ref ID, timestamp, amount, and payee in Space Mono
  4. Ambiguous or missing callback leaves the transaction as `status='processing'`; the "Something wrong?" flow is accessible from Status screen
  5. On iOS, Pay Bridge shows a calm "UPI payments require an Android device" screen — no UPI app grid is rendered
**Plans**: TBD
**UI hint**: yes

### Phase 3: Cash Entry + The Stack
**Goal**: Users can log cash spending manually and resolve or dismiss stuck UPI payments via swipeable triage cards
**Depends on**: Phase 2
**Requirements**: CASH-01, CASH-02, CASH-03, CASH-04, CASH-05, STAT-01, STAT-02, STAT-03, STAT-04, STCK-01, STCK-02, STCK-03, STCK-04, STCK-05, STCK-06, STCK-07, STCK-08, STCK-09
**Success Criteria** (what must be TRUE):
  1. User can log a cash expense with amount, category, optional note, and a date up to 30 days in the past; cash always saves as `status='success'` and never appears in The Stack
  2. The Stack tab badge shows the count of unresolved cards in terracotta; an empty Stack shows the zen-garden illustration
  3. User can swipe or tap to RESOLVE a Stack card (moves to `status='success'`, refreshes Garden total) or DISMISS it (moves to `status='failed'`)
  4. The background timer promotes any `status='processing'` transaction older than 5 minutes to `in_stack=1` automatically
  5. "Something wrong?" from any screen can manually add a transaction to The Stack
**Plans**: TBD
**UI hint**: yes

### Phase 4: Garden + History
**Goal**: Users can see their confirmed monthly spending at a glance on Garden and browse their full transaction history with filters
**Depends on**: Phase 3
**Requirements**: GARD-01, GARD-02, GARD-03, GARD-04, GARD-05, GARD-06, HIST-01, HIST-02, HIST-03, HIST-04, HIST-05, HIST-06, HIST-07
**Success Criteria** (what must be TRUE):
  1. Garden shows the confirmed monthly total (sum of `status='success'` for current month only) and the "Spending Healthy" badge with % change vs previous month
  2. The 3 most recent confirmed transactions appear as Recent Blooms; processing transactions show a mustard dot with "Pending..." label
  3. Garden shows the seedling empty state illustration when no confirmed transactions exist for the month
  4. History screen shows all non-processing transactions grouped by date with filter tabs (All · UPI · Cash · Failed); Failed rows are hidden by default and only visible in the Failed tab
  5. User can tap a transaction to see all fields, edit category and note, and share details via native share sheet
**Plans**: TBD
**UI hint**: yes

### Phase 5: Notifications
**Goal**: Users receive timely, opt-in reminders for cash logging, Stack triage, and weekly spending — each deep-linking to the right screen
**Depends on**: Phase 4
**Requirements**: NOTF-01, NOTF-02, NOTF-03, NOTF-04, NOTF-05
**Success Criteria** (what must be TRUE):
  1. EOD Cash Reminder fires daily at the user-configured time (default 21:00) and deep-links directly to Cash Entry
  2. EOD Stack Reminder fires daily at the user-configured time only when `stackCount > 0`, and deep-links to The Stack
  3. Weekly Bloom fires every Sunday at the user-configured time, shows confirmed weekly total, and deep-links to Growth
  4. When Android 13+ POST_NOTIFICATIONS permission is denied, the app shows an explanation with a link to OS Settings — notifications degrade gracefully rather than crashing
**Plans**: TBD

### Phase 6: Growth + CSV Export
**Goal**: Users can visualise their spending by category across any historical month and export their data as CSV
**Depends on**: Phase 5
**Requirements**: GRWT-01, GRWT-02, GRWT-03, GRWT-04, GRWT-05, GRWT-06, GRWT-07
**Success Criteria** (what must be TRUE):
  1. Growth screen shows confirmed total for the selected month with a month navigator (`< October 2023 >`) to browse history
  2. Bubble chart displays spending by category with circles sized proportionally (sqrt scale); tapping a bubble shows the category name and exact amount
  3. A breakdown list below the chart shows each category with icon, name, amount, and a sage progress bar
  4. Growth shows the sprout empty state illustration when no confirmed transactions exist for the selected month
  5. User can export all transaction data as a CSV file via the native share sheet
**Plans**: TBD
**UI hint**: yes

### Phase 7: Sanctuary + Dark Mode
**Goal**: Users can personalise reminders, configure security, toggle dark mode, and view their profile — all from a single settings screen
**Depends on**: Phase 6
**Requirements**: SANC-01, SANC-02, SANC-03, SANC-04, SANC-05, SANC-06, SANC-07, DARK-01, DARK-02, DARK-03
**Success Criteria** (what must be TRUE):
  1. User can set a display name and UPI handle; the app version number is visible in Sanctuary
  2. User can toggle each notification type on/off and set its time via a time picker; changes persist across app restarts
  3. User can toggle "Require Biometrics" and the dark mode theme (system / light / dark); the selected theme applies immediately across all screens
  4. User can export all transaction data as CSV, clear local cache with a confirmation dialog, and log out from Sanctuary
**Plans**: TBD
**UI hint**: yes

### Phase 8: Pre-Launch + EAS Build
**Goal**: The app builds successfully for both stores, handles schema migrations safely, and passes Play Store financial app policy review
**Depends on**: Phase 7
**Requirements**: PLAT-01, PLAT-02, PLAT-03, PLAT-04
**Success Criteria** (what must be TRUE):
  1. A versioned migration runner reads `schema_version` and applies pending migrations safely — no destructive changes on app update
  2. EAS Build produces a signed Android APK/AAB ready for Play Store submission, and a signed iOS IPA ready for App Store submission
  3. iOS build shows the "UPI payments require Android" screen on Pay Bridge; no UPI functionality is present
  4. The app passes Play Store financial app policy review with no policy violations
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation + Auth | 1/7 | In progress | - |
| 2. Pay Bridge + UPI Flow | 0/TBD | Not started | - |
| 3. Cash Entry + The Stack | 0/TBD | Not started | - |
| 4. Garden + History | 0/TBD | Not started | - |
| 5. Notifications | 0/TBD | Not started | - |
| 6. Growth + CSV Export | 0/TBD | Not started | - |
| 7. Sanctuary + Dark Mode | 0/TBD | Not started | - |
| 8. Pre-Launch + EAS Build | 0/TBD | Not started | - |
