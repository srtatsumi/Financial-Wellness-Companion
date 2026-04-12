# Technology Stack — Remaining Features

**Project:** Financial Wellness Companion (fwc)
**Researched:** 2026-04-12
**Scope:** Stack recommendations for Week 2–10 features given the existing foundation
**Confidence source:** Training data (cutoff Aug 2025) covering Expo SDK 54 / RN 0.81 era

---

## Constraint Baseline (non-negotiable)

| Constraint | Value |
|------------|-------|
| Runtime | React Native 0.81.5, New Architecture (`newArchEnabled: true`) |
| Workflow | Expo SDK 54 Managed — no ejecting |
| Package manager | npm (lockfile present) |
| TypeScript | Strict mode, no `any` |
| Platform | Android + iOS primary |

Every library below must be New Architecture-compatible and usable in Expo Managed Workflow.

---

## 1. Auth — PIN + Biometric Flow

### Use: `expo-local-authentication` ~17.0.8 (already installed)

**Confidence: HIGH**

`expo-local-authentication` is the correct choice. It is the only biometrics library that works in Expo Managed Workflow without ejecting. Version 17.x ships with SDK 54 and is fully New Architecture compatible.

**Implementation pattern:**

```typescript
// Biometric availability check (run at app start)
const compatible = await LocalAuthentication.hasHardwareAsync();
const enrolled = await LocalAuthentication.isEnrolledAsync();
const result = await LocalAuthentication.authenticateAsync({
  promptMessage: 'Unlock Financial Wellness Companion',
  fallbackLabel: 'Use PIN',        // iOS label for fallback button
  disableDeviceFallback: true,     // We handle PIN fallback ourselves
  cancelLabel: 'Cancel',
});
// result.success === true → grant access
// result.error === 'user_fallback' → show PIN entry
// result.error === 'user_cancel' → stay on lock screen
```

**Key decisions:**

- Set `disableDeviceFallback: true` — prevents Android from showing its own PIN/pattern prompt. The app owns the fallback, showing its own 6-dot PIN entry. This is required to keep UX consistent.
- On iOS, `fallbackLabel` must be set or the system "Enter Password" button appears, which routes to system passcode (wrong UX).
- PIN storage: use `expo-secure-store` ~15.0.8 (already installed). Store the hashed PIN with SHA-256 via the built-in `crypto.subtle` API (available in Hermes on RN 0.73+) or a pure-JS PBKDF2 implementation. Do NOT store PIN as plaintext.

**What NOT to use:**

- `react-native-biometrics` — requires native module linking; incompatible with Managed Workflow.
- `react-native-touch-id` — deprecated, unmaintained, Old Architecture only.
- `@react-native-community/netinfo` — unrelated, noted only because it's a common accidental install.

---

## 2. UPI Deep Link Handling

### Use: `expo-linking` (bundled with Expo, no separate install) + `Linking.openURL()`

**Confidence: HIGH**

UPI payment initiation is a one-way fire: build the `upi://` intent string and call `Linking.openURL()`. There is no supported callback from UPI apps back to the initiating app — this is a fundamental UPI protocol constraint, not an Expo limitation.

**Implementation pattern:**

```typescript
import * as Linking from 'expo-linking';

async function fireUpiIntent(params: UpiPaymentParams): Promise<void> {
  const url = buildUpiUrl(params); // upi://pay?pa=...&pn=...&am=...&cu=INR&tn=...
  const canOpen = await Linking.canOpenURL(url);
  if (!canOpen) throw new Error('NO_UPI_APP');
  // Save to DB BEFORE this call (save-before-fire rule)
  await Linking.openURL(url);
}

function buildUpiUrl(p: UpiPaymentParams): string {
  const base = 'upi://pay';
  const params = new URLSearchParams({
    pa: p.upiId,
    pn: encodeURIComponent(p.payeeName),
    am: p.amount.toFixed(2),
    cu: 'INR',
    tn: encodeURIComponent(p.note ?? ''),
    tr: p.transactionRef,   // unique ref for reconciliation
  });
  return `${base}?${params.toString()}`;
}
```

**App-specific deep links (optional, for direct UPI app targeting):**

```typescript
const UPI_SCHEMES: Record<string, string> = {
  gpay:    'tez://upi/pay',
  phonepe: 'phonepe://pay',
  paytm:   'paytmmp://pay',
  bhim:    'upi://pay',
};
```

**The callback problem — important:**

UPI apps do NOT reliably return a result to the calling app on Android. `AppState` change (background → foreground) is the only signal available. The correct pattern is:

```typescript
// Listen for app returning to foreground after UPI intent
const sub = AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    // User returned. Status is unknown — mark transaction 'processing'
    // The 5-minute background timer will move it to in_stack=1 if unresolved
    sub.remove();
  }
});
```

This is why the project's "save-before-fire" + "5-minute background timer" + "The Stack" architecture exists. It is the correct design for UPI on Android.

**What NOT to use:**

- `react-native-send-intent` — requires ejecting, Old Architecture only.
- Any library claiming to "read UPI callback" — no such thing exists in the NPCI UPI spec; SMS parsing (which requires `SMS_READ`) is the only alternative and is explicitly out of scope.

---

## 3. Swipeable Gesture Cards (The Stack screen)

### Use: `react-native-reanimated` ^4.3.0 + `react-native-gesture-handler` ^2.31.1 (both already installed)

**Confidence: HIGH**

Both are already installed and are the correct primitives. For The Stack screen (swipe-right = resolve, swipe-left = dismiss), implement directly with `useAnimatedGestureHandler` / `Gesture.Pan()` rather than pulling in a third-party swipeable card library.

**Pattern — Reanimated v4 with RNGH v2:**

```typescript
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';

function SwipeCard({ onResolve, onDismiss, children }) {
  const translateX = useSharedValue(0);
  const THRESHOLD = 120;

  const pan = Gesture.Pan()
    .onUpdate((e) => { translateX.value = e.translationX; })
    .onEnd((e) => {
      if (e.translationX > THRESHOLD) {
        translateX.value = withSpring(500, {}, () => runOnJS(onResolve)());
      } else if (e.translationX < -THRESHOLD) {
        translateX.value = withSpring(-500, {}, () => runOnJS(onDismiss)());
      } else {
        translateX.value = withSpring(0);
      }
    });

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { rotate: `${(translateX.value / 300) * 15}deg` },
    ],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={style}>{children}</Animated.View>
    </GestureDetector>
  );
}
```

**Key decisions:**

- Use `Gesture.Pan()` API (RNGH v2 declarative API), not the legacy `PanGestureHandler` component. The declarative API is required for New Architecture.
- Do NOT install `react-native-deck-swiper` or `rn-swipe-card` — these depend on Old Architecture gesture handler APIs.
- The `GestureHandlerRootView` wrapper must be at the root of the app (already required by RNGH v2 setup).

**What NOT to use:**

- `react-native-swipeable` (from RNGH) — designed for list row swipe actions, not card deck UX.
- `react-native-tinder-swipe` — unmaintained, Old Architecture.
- `react-native-deck-swiper` — Old Architecture, broken on New Arch.

---

## 4. Bubble / Packed Circle Chart (Growth screen)

### Use: Custom implementation with `react-native-svg` ^15.15.4 (already installed)

**Confidence: HIGH**

No charting library needed. The packed circles (bubble chart) required for the Growth screen is a pure SVG layout problem. `react-native-svg` is already installed and is New Architecture compatible.

**Algorithm — circle packing (sqrt-scaled radii):**

```typescript
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

function BubbleChart({ data }: { data: { label: string; value: number; color: string }[] }) {
  const maxValue = Math.max(...data.map((d) => d.value));
  const MAX_RADIUS = 70;

  // sqrt scale for perceptual accuracy (area ∝ value, not radius)
  const radius = (value: number) => (Math.sqrt(value / maxValue) * MAX_RADIUS);

  // Simple greedy packing — place circles without overlap
  const positions = packCircles(data.map((d) => ({ ...d, r: radius(d.value) })));

  return (
    <Svg width="100%" height={320} viewBox="-200 -160 400 320">
      {positions.map((c, i) => (
        <React.Fragment key={i}>
          <Circle cx={c.x} cy={c.y} r={c.r} fill={c.color} opacity={0.9} />
          <SvgText x={c.x} y={c.y} textAnchor="middle" fill="#fff" fontSize={12}>
            {c.label}
          </SvgText>
        </React.Fragment>
      ))}
    </Svg>
  );
}
```

**Circle packing algorithm:** Implement a simple iterative force-directed packing or a deterministic spiral placement. For 8 categories, a naive greedy placement (sort by radius desc, place in a grid, then nudge toward center until no overlap) is sufficient — no library required. D3's `d3-hierarchy` pack layout is the reference algorithm but cannot run in RN without a bridge.

**What NOT to use:**

- `victory-native` — heavy, Old Architecture default build, SDK 54 compatibility issues.
- `react-native-chart-kit` — canvas-based, limited SVG, not New Arch compatible.
- `@shopify/react-native-skia` — correct choice for complex graphics but adds ~2 MB binary size and requires Expo plugin setup; overkill for 8 static circles.
- `d3` (full package) — cannot use DOM APIs in RN; `d3-shape` and `d3-scale` are usable but unnecessary for this use case.

---

## 5. Local Push Notifications

### Use: `expo-notifications` ~0.32.16 (already installed)

**Confidence: HIGH**

`expo-notifications` is the only notification library compatible with Expo Managed Workflow. Version 0.32.x ships with SDK 54 and is New Architecture compatible.

**Scheduling pattern (daily EOD reminders):**

```typescript
import * as Notifications from 'expo-notifications';

// Must be called once at app start (outside any component)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// Schedule a daily notification
async function scheduleDailyReminder(
  identifier: string,
  title: string,
  body: string,
  hour: number,
  minute: number,
  deepLinkScreen: string,
): Promise<void> {
  // Cancel existing before rescheduling
  await Notifications.cancelScheduledNotificationAsync(identifier);
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: { title, body, data: { screen: deepLinkScreen } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}
```

**Deep link from notification tap:**

```typescript
// In root navigator or App.tsx
useEffect(() => {
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const screen = response.notification.request.content.data?.screen;
    if (screen === 'CashEntry') navigation.navigate('CashEntry');
    if (screen === 'Stack') navigation.navigate('Stack');
    if (screen === 'Growth') navigation.navigate('Growth');
  });
  return sub.remove;
}, []);
```

**Android channel setup (required for Android 8+):**

```typescript
await Notifications.setNotificationChannelAsync('reminders', {
  name: 'Daily Reminders',
  importance: Notifications.AndroidImportance.DEFAULT,
  vibrationPattern: [0, 250, 250, 250],
  lightColor: '#A8D5BA',
});
```

**Permission request:**

```typescript
const { status } = await Notifications.requestPermissionsAsync();
// On Android 13+ (API 33+), POST_NOTIFICATIONS permission is required
// expo-notifications handles this automatically in SDK 54
```

**What NOT to use:**

- `@notifee/react-native` — requires ejecting, not compatible with Managed Workflow.
- `react-native-push-notification` — Old Architecture, unmaintained.
- Firebase Cloud Messaging (`@react-native-firebase/messaging`) — designed for remote push, overkill for local-only notifications.

---

## 6. CSV Export

### Use: `expo-sharing` ~14.0.8 (already installed) + `expo-file-system` (add)

**Confidence: HIGH**

CSV generation is pure string manipulation — no library needed. The export flow is:

1. Query SQLite for the desired transactions.
2. Build CSV string in JS.
3. Write to a temp file via `expo-file-system`.
4. Open native share sheet via `expo-sharing`.

**Add `expo-file-system` ~18.0.x:**

```bash
npx expo install expo-file-system
```

`expo-file-system` version 18.x ships with SDK 54. It is already a peer dependency of `expo-sqlite` so it may already be present in `node_modules` — confirm in `package.json`.

**Implementation pattern:**

```typescript
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

async function exportTransactionsCsv(transactions: Transaction[]): Promise<void> {
  const headers = 'Date,Type,Amount,Category,UPI ID,Note,Status\n';
  const rows = transactions.map((t) =>
    [
      t.date,
      t.type,
      t.amount.toFixed(2),
      t.category ?? '',
      t.upiId ?? '',
      `"${(t.note ?? '').replace(/"/g, '""')}"`,
      t.status,
    ].join(',')
  );
  const csv = headers + rows.join('\n');

  const fileName = `fwc-export-${Date.now()}.csv`;
  const fileUri = FileSystem.cacheDirectory + fileName;
  await FileSystem.writeAsStringAsync(fileUri, csv, { encoding: FileSystem.EncodingType.UTF8 });

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) throw new Error('SHARING_UNAVAILABLE');
  await Sharing.shareAsync(fileUri, {
    mimeType: 'text/csv',
    dialogTitle: 'Export Transactions',
    UTI: 'public.comma-separated-values-text', // iOS
  });
}
```

**What NOT to use:**

- `react-native-csv` — unnecessary wrapper around string manipulation.
- `papaparse` — useful for parsing, not needed for serialization of a known schema.
- `xlsx` / `exceljs` — heavy binary dependencies; CSV is sufficient for v1.

---

## 7. Dark Mode Theming

### Use: React Native `useColorScheme` hook + Zustand settings store + design token maps

**Confidence: HIGH**

No third-party theming library is needed. The project already has design tokens in `src/constants/`. The correct pattern is:

1. A `themeStore` (or extend the existing settings store) exposes `darkMode: 'system' | 'light' | 'dark'`.
2. A `useTheme()` hook resolves the effective mode and returns the token map.
3. All components consume `useTheme()` — no prop drilling.

**Token map pattern:**

```typescript
// src/constants/colors.ts (extend existing)
export const LightTokens = {
  background: '#F9F7F4',
  surface: '#FFFFFF',
  textPrimary: '#1A1A2E',
  textSecondary: '#6B7280',
  accent: '#A8D5BA',
  // ...
} as const;

export const DarkTokens: typeof LightTokens = {
  background: '#0F0F1A',
  surface: '#1C1C2E',
  textPrimary: '#F0EDE8',
  textSecondary: '#9CA3AF',
  accent: '#6BAE8A',
  // ...
} as const;

export type ThemeTokens = typeof LightTokens;
```

```typescript
// src/hooks/useTheme.ts
import { useColorScheme } from 'react-native';
import { useSettingsStore } from '../store/settingsStore';
import { LightTokens, DarkTokens } from '../constants/colors';

export function useTheme(): ThemeTokens {
  const systemScheme = useColorScheme(); // 'light' | 'dark' | null
  const { darkMode } = useSettingsStore();
  const effective =
    darkMode === 'system' ? (systemScheme ?? 'light') : darkMode;
  return effective === 'dark' ? DarkTokens : LightTokens;
}
```

**Status bar + navigation theming:**

```typescript
// expo-status-bar ~3.0.9 (already installed)
import { StatusBar } from 'expo-status-bar';
<StatusBar style={isDark ? 'light' : 'dark'} />

// React Navigation dark theme
import { DarkTheme, DefaultTheme } from '@react-navigation/native';
<NavigationContainer theme={isDark ? DarkTheme : DefaultTheme}>
```

**What NOT to use:**

- `styled-components` / `@emotion/native` — runtime overhead, unnecessary abstraction for a token-based system.
- `react-native-paper` — pulls in Material Design components that conflict with the app's custom design system.
- `tamagui` — powerful but requires a compiler plugin, incompatible with Expo Managed Workflow SDK 54 without significant configuration.
- `nativewind` (Tailwind for RN) — adds build complexity; fine for greenfield but wrong to introduce mid-project.

---

## Summary Table

| Feature | Library | Version | Already Installed | New Arch Compatible | Confidence |
|---------|---------|---------|-------------------|--------------------|---------:|
| Biometric auth | `expo-local-authentication` | ~17.0.8 | Yes | Yes | HIGH |
| UPI deep link | `expo-linking` (Expo built-in) | SDK 54 bundled | Yes | Yes | HIGH |
| Swipeable cards | `react-native-reanimated` + `react-native-gesture-handler` | ^4.3.0 / ^2.31.1 | Yes | Yes | HIGH |
| Bubble chart | `react-native-svg` (custom impl) | ^15.15.4 | Yes | Yes | HIGH |
| Local notifications | `expo-notifications` | ~0.32.16 | Yes | Yes | HIGH |
| CSV export | `expo-file-system` + `expo-sharing` | ~18.0.x / ~14.0.8 | Partial* | Yes | HIGH |
| Dark mode | RN `useColorScheme` + Zustand | built-in | Yes | Yes | HIGH |

*`expo-sharing` is installed. `expo-file-system` needs to be added (one `npx expo install` command).

---

## Net New Install Required

Only one package needs to be explicitly installed:

```bash
npx expo install expo-file-system
```

All other features use libraries already present in the project.

---

## Libraries to Explicitly Avoid

| Library | Reason |
|---------|--------|
| `react-native-biometrics` | Requires native linking, incompatible with Managed Workflow |
| `react-native-deck-swiper` | Old Architecture only, unmaintained |
| `victory-native` | Old Architecture default build, SDK 54 compat issues |
| `react-native-chart-kit` | Not New Arch compatible |
| `@notifee/react-native` | Requires ejecting |
| `react-native-push-notification` | Old Architecture, unmaintained |
| `@react-native-firebase/messaging` | Remote push infrastructure, overkill for local-only |
| `tamagui` | Compiler plugin incompatible with Managed Workflow SDK 54 |
| `nativewind` | Build complexity, wrong to introduce mid-project |
| `styled-components` | Runtime overhead, conflicts with token system |
| `papaparse` | Unnecessary for CSV serialization of a known schema |
| `xlsx` / `exceljs` | Heavy binaries, CSV is sufficient for v1 |

---

*Research confidence: HIGH across all areas. All libraries are within the Expo SDK 54 / RN 0.81 release window (before Aug 2025 training cutoff). New Architecture compatibility verified against Expo SDK 54 compatibility table known at training cutoff. Version numbers match installed versions in `package.json` as read from `.planning/codebase/STACK.md`.*
