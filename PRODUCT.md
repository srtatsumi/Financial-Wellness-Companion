# Financial Wellness Companion — PRODUCT.md
> Claude Code reference document. Read this before every session.
> Platform: React Native + Expo Managed Workflow | Version: 1.0 MVP

---

## 1. WHAT THIS APP IS

A unified UPI payment initiator + expense tracker. Users send UPI payments, log cash spending, and track everything in one calm place. The app handles the "stuck payment" problem (UPI processing limbo) via a dedicated resolution screen called The Stack.

**Core principles:**
- Peace of mind over data overload
- No SMS access, no cloud, no login account — all data on device
- Local PIN + biometric auth only
- Confirmed spending only shown in totals (not processing, not failed)
- Cash is tracked manually with daily EOD reminder

---

## 2. DESIGN SYSTEM

### Colours
```ts
// src/constants/colors.ts
export const colors = {
  primary:     '#6B9080', // Sage Green — actions, FAB, active states
  bg:          '#F6FFF8', // Mint Cream — global background (light)
  bgDark:      '#1A2628', // Deep Charcoal — dark mode background
  surface:     '#EAF4F4', // Azure Mist — cards, inputs
  surfaceDark: '#1E2F2F', // dark mode cards
  text:        '#354F52', // Deep Charcoal — primary text
  textDark:    '#D4E8E0', // dark mode text
  muted:       '#829FA1', // Slate Blue — secondary text, placeholders
  alert:       '#E07A5F', // Terracotta — failed state, errors (never pure red)
  pending:     '#F4D35E', // Muted Mustard — processing state
  cash:        '#A8D5BA', // Soft Mint — cash category
  white:       '#FFFFFF',
  success:     '#6B9080', // same as primary
}
```

### Typography
```ts
// src/constants/typography.ts
export const fonts = {
  display: 'PlayfairDisplay_600SemiBold', // headings, amounts
  body:    'Nunito_400Regular',           // body copy, labels
  bodyMd:  'Nunito_500Medium',
  bodySm:  'Nunito_600SemiBold',
  bodyBd:  'Nunito_700Bold',              // buttons
  mono:    'SpaceMono_400Regular',        // amounts, UPI IDs, dates, ref IDs
}

export const fontSize = {
  xs:  11, sm: 12, base: 14, md: 15, lg: 16,
  xl: 18, '2xl': 22, '3xl': 28, '4xl': 32,
  '5xl': 40, '6xl': 48, '7xl': 52,
}
```

### Spacing & Shape
```ts
export const spacing = { xs:4, sm:8, md:12, lg:16, xl:20, '2xl':24, '3xl':32 }
export const radius  = { sm:8, md:13, lg:20, xl:22, card:24, btn:100 }
export const shadow  = {
  card: { shadowColor:'#6B9080', shadowOffset:{width:0,height:8},
          shadowOpacity:0.18, shadowRadius:16, elevation:6 }
}
```

### Categories
```ts
// src/constants/categories.ts
export const categories = [
  { id:'food',          label:'Food & Dining',  icon:'restaurant',    color:'#E07A5F' },
  { id:'transport',     label:'Transport',       icon:'car',           color:'#6B9080' },
  { id:'bills',         label:'Bills',           icon:'flash',         color:'#829FA1' },
  { id:'health',        label:'Health',          icon:'heart',         color:'#C5A3C5' },
  { id:'shopping',      label:'Shopping',        icon:'bag',           color:'#F4D35E' },
  { id:'fun',           label:'Fun',             icon:'film',          color:'#7BADD4' },
  { id:'cash',          label:'Cash',            icon:'cash',          color:'#A8D5BA' },
  { id:'others',        label:'Others',          icon:'ellipsis-h',    color:'#AAAAAA' },
]
```

### UPI Apps
```ts
// src/constants/upiApps.ts
export const upiApps = [
  { id:'googlepay',  label:'GPay',        color:'#4285F4', pkg:'com.google.android.apps.nbu.paisa.user' },
  { id:'phonepe',    label:'PhonePe',     color:'#6739B7', pkg:'com.phonepe.app' },
  { id:'paytm',      label:'Paytm',       color:'#00BAF2', pkg:'net.one97.paytm' },
  { id:'bhim',       label:'BHIM',        color:'#00A651', pkg:'in.org.npci.upiapp' },
  { id:'amazonpay',  label:'Amazon Pay',  color:'#FF9900', pkg:'in.amazon.mShop.android.shopping' },
  { id:'whatsapp',   label:'WhatsApp',    color:'#25D366', pkg:'com.whatsapp' },
]
```

---

## 3. NAVIGATION STRUCTURE

```
RootNavigator
├── AuthStack (if not authenticated)
│   ├── OnboardingScreen   (slides 1-2-3)
│   ├── PinSetupScreen     (first launch only)
│   └── PinUnlockScreen    (every launch)
│
└── MainTabs (after auth)
    ├── [ACTION] PayBridgeScreen    (not a tab — action button in nav)
    ├── [ACTION] CashEntryScreen    (not a tab — action button in nav)
    ├── [TAB] GardenScreen          (default home)
    ├── [TAB] GrowthScreen
    ├── [TAB] StackScreen           (badge shows unresolved count)
    └── [TAB] SanctuaryScreen
    
    Nested stacks:
    ├── Garden → HistoryScreen → TransactionDetailScreen
    ├── Garden/History → TransactionDetailScreen
    └── Stack → (resolves in place, no navigation)
```

**Bottom nav has 6 items:**
- Left 2: "Pay Bridge" + "Log Cash" — action buttons, always visible
- Right 4: Garden · Growth · Stack · Sanctuary — standard tabs
- Stack tab shows terracotta badge when `stackCount > 0`

---

## 4. SQLITE SCHEMA

```sql
-- src/db/schema.ts

CREATE TABLE IF NOT EXISTS schema_version (version INTEGER);

CREATE TABLE IF NOT EXISTS transactions (
  id                TEXT PRIMARY KEY,      -- UUID v4
  entry_type        TEXT NOT NULL,         -- 'upi' | 'cash'
  recipient_upi_id  TEXT,                  -- null for cash
  recipient_name    TEXT NOT NULL,
  amount            REAL NOT NULL,
  note              TEXT,
  upi_app           TEXT,                  -- null for cash
  status            TEXT NOT NULL,         -- 'processing'|'success'|'failed'|'unknown'
  category          TEXT,                  -- see categories list
  created_at        INTEGER NOT NULL,      -- unix epoch
  updated_at        INTEGER NOT NULL,      -- unix epoch
  tx_ref_id         TEXT,                  -- from UPI response
  upi_response_code TEXT,                  -- '00','ZM','BT' etc
  in_stack          INTEGER DEFAULT 0,     -- 0|1, always 0 for cash
  cash_date         TEXT                   -- 'YYYY-MM-DD', null for UPI
);
```

### Key Queries
```sql
-- Garden confirmed total (current month)
SELECT SUM(amount) FROM transactions
WHERE status = 'success'
AND strftime('%Y-%m', datetime(created_at, 'unixepoch')) = '2026-03';

-- Stack badge count
SELECT COUNT(*) FROM transactions WHERE in_stack = 1;

-- Recent Blooms (last 3 confirmed, no failed)
SELECT * FROM transactions
WHERE status = 'success'
ORDER BY created_at DESC LIMIT 3;

-- 5-minute timeout (run every 60s)
UPDATE transactions SET in_stack = 1, updated_at = strftime('%s','now')
WHERE status = 'processing'
AND in_stack = 0
AND (strftime('%s','now') - created_at) > 300;

-- History filters
-- All:    WHERE status != 'processing'
-- UPI:    WHERE entry_type = 'upi' AND status = 'success'
-- Cash:   WHERE entry_type = 'cash'
-- Failed: WHERE status = 'failed'
```

---

## 5. ZUSTAND STORES

```ts
// src/store/authStore.ts
interface AuthStore {
  isAuthenticated: boolean
  hasPin: boolean
  biometricEnabled: boolean
  setAuthenticated: (val: boolean) => void
  setHasPin: (val: boolean) => void
  setBiometricEnabled: (val: boolean) => void
  logout: () => void  // clears session, requires PIN on next open
}

// src/store/transactionStore.ts
interface TransactionStore {
  gardenTotal: number        // confirmed total current month
  stackCount: number         // unresolved in_stack count
  recentBlooms: Transaction[] // last 3 confirmed
  refreshGardenTotal: () => Promise<void>
  refreshStackCount: () => Promise<void>
  refreshRecentBlooms: () => Promise<void>
}

// src/store/settingsStore.ts
interface SettingsStore {
  darkMode: boolean
  cashReminderEnabled: boolean
  cashReminderTime: string    // 'HH:MM', default '21:00'
  stackReminderEnabled: boolean
  stackReminderTime: string   // 'HH:MM', default '21:00'
  weeklyBloomEnabled: boolean
  weeklyBloomTime: string     // 'HH:MM', default '21:00'
  userName: string
}
```

---

## 6. SCREEN SPECIFICATIONS

### 6.1 Onboarding (3 slides)
- **Slide 1:** 🌿 logo, app name (Playfair), tagline "Your calm space for every rupee", CTA "Get Started", footer "No cloud account · Everything stays on your phone"
- **Slide 2:** Privacy — "Your money, your phone." · 3 bullets: No SMS access ever / No cloud no login / Export your data anytime · CTA "Sounds good →"
- **Slide 3:** Reminders — time picker wheel (default 9:00 PM), Cash Reminder toggle (on), Stack Reminder toggle (on), CTA "Start my garden 🌿"
- Dot pagination shown on all 3 slides

### 6.2 PIN Setup (first launch after onboarding)
- Heading: "Set your garden key" · subtitle: "Used to protect your data locally"
- 6-dot PIN display · numeric keypad
- Confirm PIN step
- Optional biometric enable prompt
- Store PIN via `expo-secure-store` — never transmitted anywhere

### 6.3 PIN Unlock (every launch)
- 🌿 logo + "Welcome back"
- Biometric prompt fires automatically via `expo-local-authentication`
- Fallback: 6-dot PIN entry
- "Log Out" in Sanctuary clears session

### 6.4 The Garden (HomeScreen)
**With data:**
- Greeting: "Good morning, [Name]" (Nunito)
- Spending Healthy badge + "X% lower/higher than last month"
- Monthly Bloom Overview card: confirmed total (Playfair 40px) + "Combined UPI & Cash Spending"
- Recent Blooms: last 3 confirmed transactions
  - Row: category icon (42px azure rounded square) · payee + type/date · amount (Space Mono) · status dot
  - sage dot = UPI confirmed · soft mint dot = cash · mustard dot = processing
  - Failed transactions NEVER appear here
- "History →" link
- Processing transactions show with mustard dot + "Pending..." label

**Empty state:**
- Total shows ₹0.00
- "No Blooms in Garden" + seedling illustration
- "Tap Pay Bridge to send money or Log Cash to record spending"

### 6.5 Pay Bridge
**Normal:**
- Back arrow · "Pay Bridge" title · QR scan icon (top right)
- Amount field: large border box, Space Mono, ₹ prefix, sage border on focus
- "Sending to UPI ID or phone" input
- "What's this for?" note pill
- "SELECT GATEWAY" label · 2×2 grid of UPI app tiles (coloured circle avatars)
- On tile tap: validate → save processing record → fire UPI deep link

**Error state:**
- Input border turns terracotta
- Inline: "This doesn't look like a valid UPI ID." (Nunito, terracotta)
- App tiles dimmed, not tappable

**UPI Deep Link format:**
```
upi://pay?pa={upiId}&pn={name}&am={amount}&cu=INR&tn={note}&tr={txId}&mode=02
```
Use `expo-linking` to open. Read result callback. If ambiguous → status=processing.

### 6.6 Manual Cash Entry
- Header: × close · "Manual Cash Entry" title · ··· menu
- "AMOUNT SPENT" label · ₹ + large Space Mono digit input
- "Cash from your physical wallet" muted subtitle
- Category chips: Food · Transport · Shopping · Health · Bills + "View All"
- Date & Time: "Today · [date] · [time]" row with expand arrow (allow backdate 30 days)
- Notes: "What did you spend on? (Optional)"
- CTA: "✓ Save Entry" (sage pill, full width)
- On save: `entry_type='cash'`, `status='success'`, `in_stack=0`, `category` as selected

### 6.7 Status / Payment Recorded
- Sage green circle with white checkmark (animated on load)
- "Payment Recorded" (Playfair) — NEVER say "Payment Successful"
- "We've added this seedling to your garden."
- Ref ID + timestamp (Space Mono)
- Receipt card: Amount Paid · To (payee) · Method (UPI app) · Location (if available)
- Note field: "Add a note or feeling (optional)..."
- "CATEGORIZE THIS SPEND" chips
- "Something wrong?" (terracotta) → modal: Mark as Stuck / Mark as Failed

### 6.8 Transaction Detail
- Back arrow · "TRANSACTION DETAILS" (Space Mono caps) · Share icon
- Large amount (Playfair) · payee · UPI ID (Space Mono)
- Rows: Date & Time · Payment Method · Ref ID
- Editable category chips
- Editable note field
- "Something wrong?" (terracotta, bottom)

### 6.9 History Screen
- Filter tabs: All · UPI · Cash · Failed
- Grouped by date: Today / Yesterday / [Month Day]
- Row: category icon · payee + type · amount (Space Mono) · status
- Failed shown muted with terracotta when Failed filter active
- Tap → Transaction Detail

### 6.10 The Stack
**With cards:**
- "UNRESOLVED PAYMENTS" (sage caps) · "Review your garden" (Playfair)
- Card: receipt icon · amount (Space Mono 32px) · payee · "X hours ago" · Transaction ID
- Dot pagination for multiple cards
- DISMISS button (terracotta ×) + RESOLVE button (sage ✓) — both tap AND swipe

**Routing — transaction enters The Stack when:**
1. UPI callback returns ambiguous/no result
2. `status=processing` AND `(now - created_at) > 300` seconds
3. User taps "Something wrong?" → Mark as Stuck

**On RESOLVE:** `status='success'`, `in_stack=0`, refresh gardenTotal
**On DISMISS:** `status='failed'`, `in_stack=0`

**Empty state:**
- Zen garden illustration
- "All clear!" (Playfair) · "No mysteries here. Your garden is in order."
- "Back to Garden" sage pill button

### 6.11 Growth (Insights)
**With data:**
- "Growth" (Playfair) · download icon
- Month navigator: `< October 2023 >`
- Total Spent (Playfair 40px)
- Bubble chart: packed circles, size proportional to spend (sqrt scale), category icon centred
  - Cash bubble = Soft Mint (#A8D5BA)
  - Tap bubble → tooltip with category name + exact amount
- Breakdown list: category icon · name · amount · sage progress bar
- "Sort by Value" link

**Empty state:**
- Sprout illustration
- "Watch your garden grow"
- "Your spending patterns will appear here after your first week."

### 6.12 Sanctuary (Settings)
- "Sanctuary" (Playfair) · notification bell icon
- Profile card: avatar · name · UPI handle · edit pencil
- **Connections:** Manage UPI IDs · Linked Accounts
- **Reminders:** EOD Review (toggle + time) · Weekly Bloom (toggle + time)
- **Security:** Require Biometrics (toggle) · Auto-Lock
- **Data & Privacy:** Export Data (CSV) · Clear Local Cache
- Version number · **Log Out** button (clears session, PIN required on next open)

---

## 7. NOTIFICATIONS

```ts
// src/services/notificationService.ts
// Uses: expo-notifications

// 1. EOD Cash Reminder (daily at user-set time, default 21:00)
//    "Any cash spent today? Take 30 seconds to log it."
//    → deep links to CashEntryScreen

// 2. EOD Stack Reminder (daily at user-set time, if stackCount > 0)
//    "You have {N} card(s) in The Stack. Clear them before bed."
//    → deep links to StackScreen

// 3. Weekly Bloom (Sunday at user-set time, default 21:00)
//    "Here's how your garden grew this week — ₹{total} confirmed."
//    → deep links to GrowthScreen
```

---

## 8. AUTH FLOW

```
App launch
    │
    ▼
hasPin in SecureStore?
    │
   NO ──► OnboardingScreen ──► PinSetupScreen ──► GardenScreen
    │
   YES
    │
    ▼
PinUnlockScreen
    │
    ├── Biometric success ──► GardenScreen
    │
    └── PIN correct ──────► GardenScreen
```

Log Out (from Sanctuary):
- Clear `isAuthenticated` in authStore
- Do NOT delete PIN from SecureStore
- → PinUnlockScreen

---

## 9. UPI RESPONSE CODES

| Code | Status     | Action                    |
|------|------------|---------------------------|
| 00   | success    | Update status, show ✓     |
| ZM   | failed     | Update status, show ✗     |
| Z9   | failed     | Insufficient funds        |
| U30  | failed     | Bank debit failed         |
| BT   | processing | → The Stack (bank timeout)|
| U09  | processing | → The Stack               |
| XD   | failed     | Declined by PSP           |
| U16  | failed     | Risk threshold            |
| null/empty | processing | → The Stack (no callback) |

---

## 10. PROJECT FOLDER STRUCTURE

```
fwc/
├── PRODUCT.md                    ← this file
├── app.json
├── App.tsx                       ← entry, font loading, DB init
├── assets/
│   ├── fonts/
│   │   └── PlayfairDisplay-SemiBold.ttf
│   └── illustrations/
│       ├── seedling.svg          ← Garden empty state
│       ├── zen-garden.svg        ← Stack empty state
│       └── sprout.svg            ← Growth empty state
└── src/
    ├── constants/
    │   ├── colors.ts
    │   ├── typography.ts
    │   ├── spacing.ts
    │   ├── categories.ts
    │   └── upiApps.ts
    ├── db/
    │   ├── schema.ts             ← CREATE TABLE statements
    │   ├── database.ts           ← init, getDb()
    │   └── queries.ts            ← all SQL query functions
    ├── store/
    │   ├── authStore.ts
    │   ├── transactionStore.ts
    │   └── settingsStore.ts
    ├── services/
    │   ├── upiService.ts         ← build deep link, fire intent, read result
    │   ├── notificationService.ts
    │   └── exportService.ts      ← CSV generation
    ├── navigation/
    │   ├── RootNavigator.tsx     ← auth gate
    │   ├── AuthStack.tsx
    │   ├── MainTabs.tsx          ← 6-item bottom nav
    │   └── types.ts              ← RootStackParamList etc
    ├── screens/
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
    ├── components/
    │   ├── ui/
    │   │   ├── Card.tsx
    │   │   ├── PillButton.tsx
    │   │   ├── CategoryChip.tsx
    │   │   ├── StatusDot.tsx
    │   │   └── Toggle.tsx
    │   ├── BloomRow.tsx          ← transaction row in Garden
    │   ├── StackCard.tsx         ← swipeable card in The Stack
    │   ├── BubbleChart.tsx       ← Growth packed circle chart
    │   └── PinDots.tsx           ← 6-dot PIN display
    ├── hooks/
    │   ├── useGardenTotal.ts
    │   ├── useStackCount.ts
    │   ├── useBubbleData.ts
    │   └── useBackgroundTimer.ts ← 5-min processing timeout check
    └── utils/
        ├── formatCurrency.ts     ← ₹1,00,000 Indian formatting
        ├── formatDate.ts
        ├── uuid.ts
        └── upiValidator.ts       ← validate UPI ID format
```

---

## 11. IMPORTANT RULES FOR DEVELOPMENT

1. **Garden total = confirmed only.** Never include processing or failed in any total display.
2. **Failed transactions hidden by default.** Only shown when "Failed" filter active in History.
3. **Cash entries always `status=success`.** They never enter The Stack.
4. **Save to SQLite BEFORE firing UPI intent.** Zero data loss if app crashes.
5. **5-minute background timer** checks for orphaned processing transactions every 60s.
6. **No SMS_READ permission** — ever. Not in AndroidManifest, not in app.json.
7. **Fonts:** Playfair Display = headings/amounts. Nunito = all body. Space Mono = numbers/IDs/dates.
8. **UPI testing requires physical Android device.** Emulators will not work.
9. **PIN stored in expo-secure-store only.** Never in SQLite, never in AsyncStorage.
10. **'Payment Recorded' not 'Payment Successful'** on the Status screen. Always.

---

## 12. DEPENDENCIES TO INSTALL

```bash
# Expo packages
npx expo install expo-sqlite expo-secure-store expo-local-authentication \
  expo-notifications expo-camera expo-barcode-scanner expo-linking \
  expo-font expo-sharing expo-media-library

# npm packages  
npm install zustand react-native-reanimated react-native-gesture-handler \
  react-native-svg @react-navigation/native @react-navigation/stack \
  @react-navigation/bottom-tabs react-native-safe-area-context \
  react-native-screens uuid @types/uuid

# Google Fonts (Expo)
npx expo install @expo-google-fonts/nunito @expo-google-fonts/space-mono
```

Playfair Display must be added as a local asset in `assets/fonts/` and loaded via `expo-font`.

---

## 13. BUILD ORDER (Week by Week)

| Week | Build |
|------|-------|
| 1 | Project setup, constants, SQLite schema, Zustand stores, folder structure |
| 2 | Auth: Onboarding, PIN Setup, PIN Unlock, RootNavigator |
| 3 | Pay Bridge: form, validation, QR scanner, UPI deep link |
| 4 | Status screen + Cash Entry screen + SQLite writes |
| 5 | The Garden: confirmed total, Recent Blooms, empty state |
| 6 | The Stack: card UI, swipe gestures, 5-min timer, badge |
| 7 | Notifications: EOD Cash, EOD Stack, Weekly Bloom |
| 8 | Growth: bubble chart, breakdown list, month navigator |
| 9 | Onboarding polish + Sanctuary settings + dark mode |
| 10 | Accessibility, shimmer states, illustrations, edge cases |
| 11 | Real device testing (UPI deep links, notifications) |
| 12 | Beta (10–20 users) |
| 13 | EAS Build → Play Store + App Store submission |

---

*Last updated: March 2026 — PRD v4.0 Final*
*All design decisions resolved. Ready for development.*
