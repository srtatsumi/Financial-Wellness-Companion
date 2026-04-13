# Requirements: Financial Wellness Companion

**Defined:** 2026-04-12
**Core Value:** Confirmed spending only, calm UI — the user always knows exactly what left their wallet, with zero noise from processing or failed states.

> **Design rule:** When building any screen, read the design PNG in `designs/` AND the PRODUCT.md spec section together.
> PNG = visual truth. PRODUCT.md = behavioural truth. Map: `designs/DESIGNS.md`.

---

## v1 Requirements

### Authentication

- [ ] **AUTH-01**: App shows Onboarding (3 slides) on first launch when no PIN is set
- [ ] **AUTH-02**: User can set a 6-digit PIN with confirm step after Onboarding
- [ ] **AUTH-03**: User is prompted to enable biometric authentication after PIN setup
- [ ] **AUTH-04**: App shows PIN Unlock screen on every subsequent launch
- [ ] **AUTH-05**: Biometric prompt fires automatically on PIN Unlock screen
- [ ] **AUTH-06**: User can fall back to 6-digit PIN entry if biometric fails or is unavailable
- [ ] **AUTH-07**: RootNavigator gates MainTabs behind auth — unauthenticated users see AuthStack only
- [ ] **AUTH-08**: "Log Out" in Sanctuary clears session without deleting PIN (shows PinUnlock on next open)
- [ ] **AUTH-09**: PIN is stored in expo-secure-store only — never SQLite, never AsyncStorage

### Pay Bridge (UPI)

- [ ] **PAY-01**: User can enter an amount and UPI ID / phone number on Pay Bridge screen
- [ ] **PAY-02**: UPI ID is validated before the app grid becomes tappable (format: `name@bank`)
- [ ] **PAY-03**: User can scan a UPI QR code to auto-fill the UPI ID field
- [ ] **PAY-04**: User can select from 6 UPI apps (GPay, PhonePe, Paytm, BHIM, Amazon Pay, WhatsApp)
- [ ] **PAY-05**: Transaction is saved to SQLite with `status='processing'` BEFORE the UPI intent fires
- [ ] **PAY-06**: App fires a `upi://pay` deep link via expo-linking when a UPI app tile is tapped
- [ ] **PAY-07**: App reads the UPI callback result and updates transaction status accordingly
- [ ] **PAY-08**: Ambiguous / no callback result → `status='processing'`, transaction enters The Stack if >5 min
- [ ] **PAY-09**: On iOS, Pay Bridge shows a friendly "UPI payments require an Android device" screen — no UPI functionality
- [ ] **PAY-10**: Input error state: terracotta border + inline error message, app tiles dimmed and non-tappable

### Cash Entry

- [ ] **CASH-01**: User can log a cash expense with amount, category, optional note, and date
- [ ] **CASH-02**: Cash entries always save with `status='success'` and `entry_type='cash'`
- [ ] **CASH-03**: Cash entries never enter The Stack (`in_stack` always 0)
- [ ] **CASH-04**: User can backdate a cash entry up to 30 days
- [ ] **CASH-05**: Category selection via chips (top 5 visible + "View All" for all 8)

### Status Screen

- [ ] **STAT-01**: After a UPI intent fires, user sees a "Payment Recorded" confirmation screen (never "Payment Successful")
- [ ] **STAT-02**: Status screen shows ref ID, timestamp, amount, payee, method (Space Mono)
- [ ] **STAT-03**: User can add/edit a note and categorize the spend from the Status screen
- [ ] **STAT-04**: "Something wrong?" link opens a modal with "Mark as Stuck" and "Mark as Failed" options

### The Garden (Home)

- [ ] **GARD-01**: Garden shows confirmed monthly total (sum of `status='success'` for current month only)
- [ ] **GARD-02**: Garden shows last 3 confirmed transactions as Recent Blooms (no failed, no processing)
- [ ] **GARD-03**: Processing transactions appear in Recent Blooms with mustard dot + "Pending..." label
- [ ] **GARD-04**: Garden shows empty state (seedling illustration) when no confirmed transactions exist
- [ ] **GARD-05**: "Spending Healthy" badge shows % change vs previous month
- [ ] **GARD-06**: "History →" link navigates to History screen

### History & Transaction Detail

- [ ] **HIST-01**: History screen shows all non-processing transactions grouped by date (Today / Yesterday / Month Day)
- [ ] **HIST-02**: Filter tabs: All · UPI · Cash · Failed — Failed tab shows muted terracotta rows
- [ ] **HIST-03**: Failed transactions are hidden by default (only visible in Failed filter)
- [ ] **HIST-04**: Tapping a transaction row navigates to Transaction Detail screen
- [ ] **HIST-05**: Transaction Detail shows all fields: amount, payee, UPI ID, date/time, method, ref ID
- [ ] **HIST-06**: User can edit category and note from Transaction Detail screen
- [ ] **HIST-07**: User can share transaction details via native share sheet from Transaction Detail

### The Stack

- [ ] **STCK-01**: The Stack shows all transactions where `in_stack = 1`
- [ ] **STCK-02**: Stack tab badge shows count of unresolved cards in terracotta when `stackCount > 0`
- [ ] **STCK-03**: User can RESOLVE a Stack card → `status='success'`, `in_stack=0`, garden total refreshes
- [ ] **STCK-04**: User can DISMISS a Stack card → `status='failed'`, `in_stack=0`
- [ ] **STCK-05**: Both tap (button) and swipe gestures trigger resolve/dismiss
- [ ] **STCK-06**: Multiple Stack cards shown with dot pagination
- [ ] **STCK-07**: Stack shows empty state (zen-garden illustration + "All clear!") when no unresolved cards
- [ ] **STCK-08**: 5-minute background timer runs every 60s — moves `status='processing'` transactions older than 300s to `in_stack=1`
- [ ] **STCK-09**: "Something wrong?" on any screen can manually add a transaction to The Stack

### Notifications

- [ ] **NOTF-01**: EOD Cash Reminder fires daily at user-set time (default 21:00) — deep links to Cash Entry
- [ ] **NOTF-02**: EOD Stack Reminder fires daily at user-set time if `stackCount > 0` — deep links to Stack
- [ ] **NOTF-03**: Weekly Bloom fires every Sunday at user-set time — shows confirmed weekly total, deep links to Growth
- [ ] **NOTF-04**: Notification permission is requested during Onboarding (Slide 3)
- [ ] **NOTF-05**: App handles Android 13+ exact alarm permission gracefully with recovery UX if denied

### Growth (Insights)

- [ ] **GRWT-01**: Growth screen shows total confirmed spending for selected month (Playfair 40px)
- [ ] **GRWT-02**: Month navigator lets user browse historical months (`< October 2023 >`)
- [ ] **GRWT-03**: Bubble chart shows spending by category — circles sized by sqrt(amount), category icon centred
- [ ] **GRWT-04**: Tapping a bubble shows a tooltip with category name and exact amount
- [ ] **GRWT-05**: Breakdown list below chart: category icon · name · amount · sage progress bar
- [ ] **GRWT-06**: Growth shows empty state (sprout illustration) when no data for selected month
- [ ] **GRWT-07**: User can export spending data as CSV via native share sheet

### Sanctuary (Settings)

- [ ] **SANC-01**: User can set their display name and UPI handle in a profile card
- [ ] **SANC-02**: User can toggle and set time for EOD Cash Reminder, EOD Stack Reminder, Weekly Bloom
- [ ] **SANC-03**: User can toggle "Require Biometrics" and configure Auto-Lock
- [ ] **SANC-04**: User can export all transaction data as CSV
- [ ] **SANC-05**: User can clear local cache (with confirmation dialog)
- [ ] **SANC-06**: "Log Out" button clears session (does not delete PIN or data)
- [ ] **SANC-07**: App version number shown in Sanctuary

### Dark Mode

- [ ] **DARK-01**: App supports full dark mode using design token system (`bgDark`, `surfaceDark`, `textDark`)
- [ ] **DARK-02**: Dark mode toggle available in Sanctuary
- [ ] **DARK-03**: All screens and components respect the dark mode setting

### Platform & Launch

- [ ] **PLAT-01**: App builds successfully with EAS Build for Android (Play Store)
- [ ] **PLAT-02**: App builds successfully with EAS Build for iOS (App Store) — Pay Bridge shows Android-only screen
- [ ] **PLAT-03**: SQLite migration runner handles schema upgrades safely on app update
- [ ] **PLAT-04**: App passes Play Store financial app policy review

---

## v2 Requirements

### Enhanced UPI Features

- **UPI2-01**: UPI ID address book (save frequent recipients)
- **UPI2-02**: Scheduled / recurring UPI payments
- **UPI2-03**: Split payment tracking

### Social & Sharing

- **SOCL-01**: Share a "spending report" card (image) for the month
- **SOCL-02**: Shared expense tracking between household members (requires cloud)

### Advanced Analytics

- **ANLX-01**: Year-over-year spending comparison
- **ANLX-02**: Budget setting per category with alerts
- **ANLX-03**: Merchant-level spending analysis

### Cloud Sync (future milestone)

- **SYNC-01**: Optional encrypted cloud backup
- **SYNC-02**: Multi-device sync

---

## Out of Scope

| Feature | Reason |
|---------|--------|
| SMS_READ permission | Core product principle — deliberate privacy decision; violates app store trust |
| UPI auto-confirmation via SMS | Requires SMS_READ — permanently excluded |
| Cloud sync / remote backend | Local-only is a v1 design constraint; v2 consideration only |
| In-app account / login | No cloud = no account needed |
| Real-time bank balance | No bank API integration; not needed for this use case |
| Multiple UPI profiles | Single identity sufficient for v1 |
| OAuth / social login | No cloud account = no need |
| Web support | Mobile-first; Expo web possible but not a v1 target |
| UPI payments on iOS | `upi://` scheme is Android-only; iOS gets a friendly explanation screen |
| Push notifications to other devices | Local notifications only; no push server |
| Gamification / streaks | Contradicts calm design positioning |

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 — Foundation + Auth | Pending |
| AUTH-02 | Phase 1 — Foundation + Auth | Pending |
| AUTH-03 | Phase 1 — Foundation + Auth | Pending |
| AUTH-04 | Phase 1 — Foundation + Auth | Pending |
| AUTH-05 | Phase 1 — Foundation + Auth | Pending |
| AUTH-06 | Phase 1 — Foundation + Auth | Pending |
| AUTH-07 | Phase 1 — Foundation + Auth | Pending |
| AUTH-08 | Phase 1 — Foundation + Auth | Pending |
| AUTH-09 | Phase 1 — Foundation + Auth | Pending |
| PAY-01 | Phase 2 — Pay Bridge + UPI Flow | Pending |
| PAY-02 | Phase 2 — Pay Bridge + UPI Flow | Pending |
| PAY-03 | Phase 2 — Pay Bridge + UPI Flow | Pending |
| PAY-04 | Phase 2 — Pay Bridge + UPI Flow | Pending |
| PAY-05 | Phase 2 — Pay Bridge + UPI Flow | Pending |
| PAY-06 | Phase 2 — Pay Bridge + UPI Flow | Pending |
| PAY-07 | Phase 2 — Pay Bridge + UPI Flow | Pending |
| PAY-08 | Phase 2 — Pay Bridge + UPI Flow | Pending |
| PAY-09 | Phase 2 — Pay Bridge + UPI Flow | Pending |
| PAY-10 | Phase 2 — Pay Bridge + UPI Flow | Pending |
| CASH-01 | Phase 3 — Cash Entry + The Stack | Pending |
| CASH-02 | Phase 3 — Cash Entry + The Stack | Pending |
| CASH-03 | Phase 3 — Cash Entry + The Stack | Pending |
| CASH-04 | Phase 3 — Cash Entry + The Stack | Pending |
| CASH-05 | Phase 3 — Cash Entry + The Stack | Pending |
| STAT-01 | Phase 3 — Cash Entry + The Stack | Pending |
| STAT-02 | Phase 3 — Cash Entry + The Stack | Pending |
| STAT-03 | Phase 3 — Cash Entry + The Stack | Pending |
| STAT-04 | Phase 3 — Cash Entry + The Stack | Pending |
| STCK-01 | Phase 3 — Cash Entry + The Stack | Pending |
| STCK-02 | Phase 3 — Cash Entry + The Stack | Pending |
| STCK-03 | Phase 3 — Cash Entry + The Stack | Pending |
| STCK-04 | Phase 3 — Cash Entry + The Stack | Pending |
| STCK-05 | Phase 3 — Cash Entry + The Stack | Pending |
| STCK-06 | Phase 3 — Cash Entry + The Stack | Pending |
| STCK-07 | Phase 3 — Cash Entry + The Stack | Pending |
| STCK-08 | Phase 3 — Cash Entry + The Stack | Pending |
| STCK-09 | Phase 3 — Cash Entry + The Stack | Pending |
| GARD-01 | Phase 4 — Garden + History | Pending |
| GARD-02 | Phase 4 — Garden + History | Pending |
| GARD-03 | Phase 4 — Garden + History | Pending |
| GARD-04 | Phase 4 — Garden + History | Pending |
| GARD-05 | Phase 4 — Garden + History | Pending |
| GARD-06 | Phase 4 — Garden + History | Pending |
| HIST-01 | Phase 4 — Garden + History | Pending |
| HIST-02 | Phase 4 — Garden + History | Pending |
| HIST-03 | Phase 4 — Garden + History | Pending |
| HIST-04 | Phase 4 — Garden + History | Pending |
| HIST-05 | Phase 4 — Garden + History | Pending |
| HIST-06 | Phase 4 — Garden + History | Pending |
| HIST-07 | Phase 4 — Garden + History | Pending |
| NOTF-01 | Phase 5 — Notifications | Pending |
| NOTF-02 | Phase 5 — Notifications | Pending |
| NOTF-03 | Phase 5 — Notifications | Pending |
| NOTF-04 | Phase 5 — Notifications | Pending |
| NOTF-05 | Phase 5 — Notifications | Pending |
| GRWT-01 | Phase 6 — Growth + CSV Export | Pending |
| GRWT-02 | Phase 6 — Growth + CSV Export | Pending |
| GRWT-03 | Phase 6 — Growth + CSV Export | Pending |
| GRWT-04 | Phase 6 — Growth + CSV Export | Pending |
| GRWT-05 | Phase 6 — Growth + CSV Export | Pending |
| GRWT-06 | Phase 6 — Growth + CSV Export | Pending |
| GRWT-07 | Phase 6 — Growth + CSV Export | Pending |
| SANC-01 | Phase 7 — Sanctuary + Dark Mode | Pending |
| SANC-02 | Phase 7 — Sanctuary + Dark Mode | Pending |
| SANC-03 | Phase 7 — Sanctuary + Dark Mode | Pending |
| SANC-04 | Phase 7 — Sanctuary + Dark Mode | Pending |
| SANC-05 | Phase 7 — Sanctuary + Dark Mode | Pending |
| SANC-06 | Phase 7 — Sanctuary + Dark Mode | Pending |
| SANC-07 | Phase 7 — Sanctuary + Dark Mode | Pending |
| DARK-01 | Phase 7 — Sanctuary + Dark Mode | Pending |
| DARK-02 | Phase 7 — Sanctuary + Dark Mode | Pending |
| DARK-03 | Phase 7 — Sanctuary + Dark Mode | Pending |
| PLAT-01 | Phase 8 — Pre-Launch + EAS Build | Pending |
| PLAT-02 | Phase 8 — Pre-Launch + EAS Build | Pending |
| PLAT-03 | Phase 8 — Pre-Launch + EAS Build | Pending |
| PLAT-04 | Phase 8 — Pre-Launch + EAS Build | Pending |

**Coverage:**
- v1 requirements: 76 total (9 AUTH + 10 PAY + 5 CASH + 4 STAT + 9 STCK + 6 GARD + 7 HIST + 5 NOTF + 7 GRWT + 7 SANC + 3 DARK + 4 PLAT)
- Mapped to phases: 76
- Unmapped: 0 ✓

---
*Requirements defined: 2026-04-12*
*Last updated: 2026-04-12 — traceability table expanded with per-requirement phase assignments after roadmap creation*
