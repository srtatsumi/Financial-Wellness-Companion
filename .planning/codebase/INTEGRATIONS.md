# External Integrations

**Analysis Date:** 2026-04-12

## APIs & External Services

**None detected.** This is a fully offline, on-device application. No HTTP clients, no fetch calls, no remote API SDKs are present in the codebase. All data lives in a local SQLite database.

## Data Storage

**Databases:**
- Type: SQLite (embedded, on-device)
- Provider: `expo-sqlite` ~16.0.10
- Client: Direct `expo-sqlite` async API (no ORM)
- DB file: `fwc.db` (opened via `SQLite.openDatabaseAsync`)
- WAL mode enabled for concurrent read performance
- Schema managed via migration array in `src/db/schema.ts`
- Singleton accessor in `src/db/database.ts`

**File Storage:**
- Local filesystem only (via Expo managed directories)
- `expo-sharing` ~14.0.8 used to export data via native share sheet

**Caching:**
- In-memory Zustand stores (`src/store/transactionStore.ts`, `src/store/authStore.ts`) serve as a runtime cache layer over SQLite

## Authentication & Identity

**Auth Provider:** Custom (fully local, no third-party identity service)

**Implementation:**
- PIN stored encrypted via `expo-secure-store` ~15.0.8
- Biometric authentication via `expo-local-authentication` ~17.0.8 (fingerprint / face ID)
- Session state managed in Zustand: `src/store/authStore.ts`
- No JWTs, OAuth, or remote auth — authentication is purely on-device

## Monitoring & Observability

**Error Tracking:** None detected — no Sentry, Datadog, or similar SDK present

**Logs:** None configured — no logging framework; relies on default React Native console output

## CI/CD & Deployment

**Hosting:** Not applicable (mobile app — distributed via app stores)

**CI Pipeline:** None detected — no GitHub Actions, CircleCI, or similar config files present

## UPI App Integration

**Outgoing deep-links (Android intent-based):**
- Google Pay — `com.google.android.apps.nbu.paisa.user`
- PhonePe — `com.phonepe.app`
- Paytm — `net.one97.paytm`
- BHIM — `in.org.npci.upiapp`
- Amazon Pay — `in.amazon.mShop.android.shopping`
- WhatsApp Pay — `com.whatsapp`
- Defined in `src/constants/upiApps.ts`
- UPI QR code scanning via `expo-barcode-scanner` ^13.0.1 and `expo-camera` ~17.0.10

These are not HTTP integrations — they are native Android package intents launched from within the app to hand off UPI payments to third-party apps.

## Notifications

**Local Notifications:**
- `expo-notifications` ~0.32.16 is installed and registered as a dependency
- No remote push notification server or FCM/APNs credentials are configured
- Intended for on-device scheduled or triggered alerts (e.g., stale transaction reminders)

## Environment Configuration

**Required env vars:** None — the app has no remote services requiring API keys or secrets

**Secrets location:** PIN stored in `expo-secure-store` on the device; no project-level secrets

## Webhooks & Callbacks

**Incoming:** None

**Outgoing:** None

---

*Integration audit: 2026-04-12*
