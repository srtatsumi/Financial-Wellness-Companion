# Testing Patterns

**Analysis Date:** 2026-04-12

## Test Framework

**Runner:**
- Not configured. No `jest.config.*`, `vitest.config.*`, or equivalent detected.
- No test runner listed in `package.json` scripts or `devDependencies`.

**Assertion Library:**
- Not applicable — no testing library present.

**Run Commands:**
```bash
# No test commands configured
```

## Test File Organization

**Location:**
- No test files exist in the project. No `*.test.*`, `*.spec.*`, or `__tests__/` directories found.

**Naming:**
- No pattern established.

**Structure:**
- No pattern established.

## Test Types

**Unit Tests:** Not present.

**Integration Tests:** Not present.

**E2E Tests:** Not present.

## Coverage

**Requirements:** None enforced — no coverage tooling configured.

## Current Test Surface

The following modules contain logic that would benefit from tests, listed by priority:

**`src/db/database.ts`**
- `initDatabase()` — runs migrations, sets schema version, enables WAL
- `getDb()` — throws if called before init; singleton pattern

**`src/store/transactionStore.ts`**
- `refreshGardenTotal()` — aggregates monthly spend from SQLite
- `refreshStackCount()` — counts in-stack transactions
- `refreshRecentBlooms()` — fetches last 3 success records
- `currentYearMonth()` — private helper that formats current date as `YYYY-MM`

**`src/store/authStore.ts`**
- State transitions: `setAuthenticated`, `setHasPin`, `setBiometricEnabled`
- `logout()` — must only reset `isAuthenticated`, not `hasPin`

**`src/constants/categories.ts`**
- `CategoryId` type derivation from `as const` array

**`src/constants/upiApps.ts`**
- `UpiAppId` type derivation from `as const` array

## Recommended Setup (when testing is introduced)

Based on the tech stack (Expo + React Native + TypeScript), the standard approach is:

**Recommended runner:** Jest with `@testing-library/react-native`

**Suggested `devDependencies` to add:**
```json
{
  "jest": "^29.x",
  "jest-expo": "^54.x",
  "@testing-library/react-native": "^12.x",
  "@types/jest": "^29.x"
}
```

**Suggested `package.json` scripts:**
```json
{
  "test": "jest",
  "test:watch": "jest --watch",
  "test:coverage": "jest --coverage"
}
```

**Suggested `jest.config.js`:**
```javascript
module.exports = {
  preset: 'jest-expo',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)'
  ]
}
```

**Suggested test file location convention:**
- Co-locate tests alongside source: `src/store/transactionStore.test.ts`
- Or use a top-level `__tests__/` mirror of `src/`

**Mocking pattern for expo-sqlite:**
```typescript
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn().mockResolvedValue({
    execAsync: jest.fn(),
    getFirstAsync: jest.fn(),
    getAllAsync: jest.fn(),
    runAsync: jest.fn(),
  }),
}))
```

**Zustand store testing pattern:**
```typescript
import { useAuthStore } from '../src/store/authStore'

beforeEach(() => {
  useAuthStore.setState({
    isAuthenticated: false,
    hasPin: false,
    biometricEnabled: false,
  })
})

it('logout clears isAuthenticated but preserves hasPin', () => {
  useAuthStore.setState({ isAuthenticated: true, hasPin: true })
  useAuthStore.getState().logout()
  expect(useAuthStore.getState().isAuthenticated).toBe(false)
  expect(useAuthStore.getState().hasPin).toBe(true)
})
```

---

*Testing analysis: 2026-04-12*
