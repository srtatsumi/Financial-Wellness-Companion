# Feature Landscape

**Domain:** UPI payment initiator + manual expense tracker (India, local-only, privacy-first)
**Researched:** 2026-04-12
**Confidence note:** WebSearch unavailable. Findings based on training knowledge of GPay, PhonePe, Paytm, Walnut, Money Manager, and NPCI UPI spec (training cutoff Aug 2025). Confidence levels noted per section.

---

## Table Stakes

Features users expect. Missing = product feels incomplete or untrustworthy.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Send UPI payment (amount + UPI ID) | Core reason the app exists | Med | Already specced: Pay Bridge |
| UPI app selector (GPay, PhonePe, etc.) | Users have a preferred app — forcing one kills adoption | Low | Already specced: 6-app grid |
| Payment confirmation screen | Every UPI app shows one; users expect acknowledgement | Low | Already specced: Status screen |
| Transaction history list | "Did that payment go through?" is the #1 post-payment question | Med | Already specced: History screen |
| Filter history by type (UPI / Cash / Failed) | Users distinguish money movement types | Low | Already specced: All/UPI/Cash/Failed tabs |
| Manual cash entry | Wallets and ATM withdrawals exist; tracker is incomplete without cash | Med | Already specced: Cash Entry screen |
| Category tagging per transaction | Baseline expectation from any expense tracker | Low | Already specced: 8 categories |
| Monthly spending total | "How much did I spend this month?" is the primary insight question | Low | Already specced: Garden total |
| Local PIN / biometric auth | Sensitive financial data — no auth = trust failure | Med | Already specced: PIN + biometrics |
| Transaction detail view | Users tap rows; if nothing opens, app feels broken | Low | Already specced: Transaction Detail |
| Edit note / category after the fact | Tagging is often done in retrospect | Low | Already specced: editable fields in Detail |
| Empty states | Without them, blank screens read as loading failures | Low | Already specced: seedling / zen-garden / sprout illustrations |
| Privacy disclosure in onboarding | Indian users are now alert to data collection; absence of disclosure is a red flag | Low | Already specced: Slide 2 |
| Spending by category breakdown | "Where does my money go?" is the second-most-asked question | Med | Already specced: Growth bubble chart + breakdown list |

**Confidence: HIGH** — These are established patterns across the entire Indian UPI/fintech category as of 2025.

---

## Differentiators

Features that set FWC apart. Not universally expected, but meaningfully valued.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| The Stack — stuck payment triage | No other consumer app addresses UPI processing limbo explicitly; users currently check bank SMS manually | High | Unique to FWC; swipeable resolve/dismiss cards already specced |
| "Payment Recorded" (not "Successful") | Honest UX; every other app lies. Builds trust with users who have had failed-but-shown-as-success experiences | Low | Copy-level decision already specced |
| Save-before-fire architecture | Zero data loss on app crash mid-payment; invisible but meaningful | Med | Already specced as dev rule |
| Calm visual language (garden metaphor) | Finance apps are anxiety machines. Green, botanical, spatial theming is genuinely rare | Med | Already specced: design system |
| No cloud / no login | Privacy moat. GPay, PhonePe require Google/phone account. FWC has zero server-side data | High | Already specced as core principle |
| Confirmed-only totals | Other apps inflate totals with processing amounts. FWC shows only what actually left the wallet | Low | Already specced: Garden total rule |
| EOD Cash Reminder notification | Walnut did this well before shutting down. Nobody does it meaningfully now | Low | Already specced: notification service |
| Stack Reminder notification | Surfaces unresolved payments before they're forgotten. Novel framing | Low | Already specced: notification service |
| Weekly Bloom summary notification | Positive framing of spend review (growth, not anxiety) | Low | Already specced: Weekly Bloom notification |
| Backdate cash entry (30 days) | Users often log retroactively. Hard date constraint is a friction point in competitors | Low | Already specced: cash_date field |
| Export to CSV | Data portability as a trust signal; users who care about privacy also want their data out | Med | Already specced: exportService |
| Bubble chart (sqrt-scaled packed circles) | Distinctly more spatial than bar charts. Reinforces the garden/organic aesthetic | High | Already specced: BubbleChart component |
| Month navigator in Growth | Compare months without rebuilding the query. Common gap in simple trackers | Med | Already specced: Growth screen |

**Confidence: HIGH for Stack uniqueness, calm positioning, and privacy moat. MEDIUM for bubble chart aesthetic differentiation (subjective).**

---

## Anti-Features

Features to explicitly NOT build — either dark patterns, privacy violations, or scope creep that erodes the calm positioning.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| SMS_READ permission | Privacy violation; Play Store policy risk; unnecessary given deep link callback | Use expo-linking UPI callback only |
| Real-time bank balance display | Requires banking API / account linking; destroys the local-only guarantee | Omit entirely — out of scope v1 |
| Spending "scores" or "grades" | Gamified shame mechanics. Antithetical to calm positioning. Walnut's score drove anxiety, not change | Show neutral totals; month-over-month delta is enough |
| Push notification spam | Finance apps are notorious for daily unsolicited pings. Users disable and churn | All notifications user-configured with toggle + time picker |
| "You're overspending!" alerts | Judgmental framing. Users disengage when they feel surveilled by their own app | If ever added: frame as "higher than last month" not failure |
| UPI payment initiation without saving first | Crash during deep link hand-off = lost transaction record | Save-before-fire is mandatory (already a dev rule) |
| Auto-categorization via ML | Requires either cloud or large on-device model; false positives erode trust in data | Manual category selection with optional "Others" fallback |
| Social features / splits | Splits require identity; identity requires accounts or contacts access; both break local-only | Out of scope v1 |
| Referral / rewards system | Dark pattern that trains users to make payments for incentive, not need | Never |
| Processing transactions in totals | Inflates the number. Users feel robbed when processing later resolves as failed | Confirmed-only in Garden total (already a product rule) |
| Required onboarding account creation | Any mandatory sign-up that precedes value delivery creates drop-off | PIN setup only; onboarding is informational + reminder config |
| Default-on analytics / tracking | Erodes stated privacy position | No analytics SDK unless explicitly opt-in (v1: no analytics at all) |
| Dark mode opt-out | Users with dark mode system preference expect it respected | System preference + manual toggle in Sanctuary |
| QR code required for payment | Adding QR scan as the only path alienates users who know UPI IDs by memory | QR is supplementary (scan icon in Pay Bridge) not required |

**Confidence: HIGH** — These anti-patterns are documented extensively in Indian fintech post-mortems and Play Store review analyses as of 2025 training data.

---

## UPI Payment Result Handling — Standard Developer Patterns

This section is specific to the UPI deep link integration (Week 3). These are the patterns developers use.

| Pattern | What It Does | FWC Decision |
|---------|--------------|--------------|
| Save to DB before firing intent | Guarantees a record exists even if app is killed | Already a hard rule |
| Read `Status` param from returning URL | `upi://pay?Status=SUCCESS&txnId=...` comes back via deep link callback | Use expo-linking `getInitialURL` + `addEventListener` |
| Treat missing/null callback as processing | App switch can lose the callback on low-memory devices | Already handled: null/empty → processing → Stack |
| 5-minute processing timeout | Bank timeout window; after that, payment is either through or stuck | Already a dev rule: background timer every 60s |
| Use `tr` param (transaction reference) for idempotency | If intent fires twice, `tr` lets you detect duplicate records | Already in schema: `tx_ref_id` |
| Never rely on UPI app's success screen as confirmation | Apps show success before bank settlement; misleading | Already handled: "Payment Recorded" copy |
| Response code `00` = success; anything else needs interpretation | `ZM`, `Z9`, `U30`, `BT`, `U09`, `XD`, `U16` all mean different things | Already in PRODUCT.md Section 9 |
| Android: use `Intent` flags to return to calling app | Without `FLAG_ACTIVITY_NEW_TASK`, UPI app may not return | expo-linking handles this; verify on physical device |
| iOS: UPI deep links less reliable (limited UPI adoption on iOS) | PhonePe/GPay iOS support UPI but behavior varies | Test explicitly; iOS users may need QR path more |

**Confidence: HIGH for Android patterns (NPCI spec + developer community). MEDIUM for iOS specifics (less documented, more variable).**

---

## Feature Dependencies

```
PIN Setup ──────────────────────────────────► All main screens (auth gate)
Pay Bridge ──────────────────────────────────► Status screen (payment result)
Pay Bridge ──────────────────────────────────► The Stack (ambiguous result)
Status screen ──────────────────────────────► Garden total refresh
Cash Entry ─────────────────────────────────► Garden total refresh
Garden total ───────────────────────────────► Growth screen (monthly aggregate)
Transaction list ───────────────────────────► Transaction Detail
Transaction Detail ─────────────────────────► "Something wrong?" → The Stack
The Stack (resolve) ────────────────────────► Garden total refresh
Background timer ───────────────────────────► The Stack (auto-escalation)
Stack count ────────────────────────────────► Stack tab badge
Stack count ────────────────────────────────► EOD Stack Reminder notification
Settings (reminder toggles + times) ───────► Notification scheduling
Export ─────────────────────────────────────► History (full transaction set)
Dark mode toggle ───────────────────────────► Design token system (all screens)
```

**Critical path:** PIN Setup → Pay Bridge → Status → Garden. Everything else branches from this trunk.

---

## "Calm Finance" Positioning — What Makes It Work in Practice

Calm finance is not just an aesthetic choice. It is a functional constraint that shapes feature decisions.

**Confidence: MEDIUM** — Based on analysis of Headspace, Calm, and finance apps that have positioned similarly (Copilot, Emma, Cleo's "anti-anxiety" mode). No direct Indian precedent found in training data.

**What calm finance requires in practice:**

1. **No red unless something is actually wrong.** FWC correctly uses terracotta (not pure red) only for failed/error states. Pending is mustard, success is sage. Color communicates truth, not alarm.

2. **Totals that never lie.** Confirmed-only totals means users never see a number that later shrinks (processing resolves as failed). The number goes up and stays up. This is a trust primitive.

3. **Notification as invitation, not surveillance.** Every notification in FWC is opt-in with a time picker. "Any cash spent today?" is an invitation to reflect, not a guilt trigger. The framing matters: "Your garden grew ₹X" not "You spent ₹X this week."

4. **No velocity pressure.** GPay and PhonePe are optimized for payment throughput — quick payments, quick next action. FWC has no "Send Again" shortcut, no recent payees quick-access. The calm path is intentional.

5. **Emptiness is acceptable.** Zen garden illustration for empty Stack is a designed state, not an error. Apps that treat empty states as failures make users feel they aren't using the product correctly. FWC's empty states are peaceful.

6. **Data export, not data lock-in.** Giving users CSV export is a trust signal: "We're not holding your data hostage." This reduces anxiety about app abandonment.

---

## MVP Recommendation

The v1 scope as defined in PRODUCT.md is already well-calibrated. No additions recommended.

**Prioritize in order:**

1. Pay Bridge + Status screen — core utility; without this, the app does nothing unique
2. The Stack — the primary differentiator; validates the key hypothesis
3. Garden total + Recent Blooms — feedback loop; makes paying through the app feel rewarding
4. Cash Entry — completes the "whole wallet" picture
5. History screen — addresses the #1 post-payment question
6. Growth screen — adds insight layer after data accumulates
7. Notifications — retention mechanism; schedule after core UX is stable
8. Sanctuary + dark mode — polish; defer until core flows are solid

**Defer to v2:**

- QR code scanning (specified but lower priority than UPI ID entry)
- Multiple UPI profiles (out of scope v1, confirmed)
- Social features / splits (anti-feature for v1)
- Web support (anti-feature for v1 focus)
- Bank balance display (out of scope, confirmed)

---

## Sources

- PRODUCT.md (PRD v4.0 Final, March 2026) — primary project source
- PROJECT.md — requirements and constraints
- Training knowledge: NPCI UPI deep link specification, Android Intent handling patterns, Indian fintech app category analysis (GPay, PhonePe, Paytm, Walnut, Money Manager) as of Aug 2025 training cutoff
- WebSearch unavailable at research time — flag for validation on iOS UPI behavior and current Walnut/Money Manager feature parity
