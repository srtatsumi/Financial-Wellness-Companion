# Coding Conventions

**Analysis Date:** 2026-04-12

## Naming Patterns

**Files:**
- PascalCase for React components: `App.tsx`
- camelCase for non-component modules: `database.ts`, `authStore.ts`, `transactionStore.ts`
- camelCase for constant files: `colors.ts`, `typography.ts`, `categories.ts`, `upiApps.ts`
- Directory names are lowercase and singular: `src/constants/`, `src/db/`, `src/store/`

**Functions:**
- camelCase for all functions: `getDb()`, `initDatabase()`, `currentYearMonth()`
- Async functions use descriptive verb names: `refreshGardenTotal()`, `refreshStackCount()`, `refreshRecentBlooms()`
- Boolean setters prefixed with `set`: `setAuthenticated()`, `setHasPin()`, `setBiometricEnabled()`

**Variables and Constants:**
- camelCase for local variables and exported objects: `colors`, `fonts`, `fontSize`, `spacing`, `radius`, `shadow`
- SCREAMING_SNAKE_CASE for SQL DDL and schema constants: `CREATE_TRANSACTIONS_TABLE`, `ALL_MIGRATIONS`, `SCHEMA_VERSION`, `QUERIES`
- Module-private singletons prefixed with underscore: `_db`

**Types and Interfaces:**
- PascalCase for interfaces: `AuthStore`, `TransactionStore`, `Transaction`
- `type` aliases derived from `as const` arrays use PascalCase with `Id` suffix: `CategoryId`, `UpiAppId`
- Interfaces for store shapes are declared inline in the same file as the store

**Zustand Stores:**
- Hook-style export named `use[Name]Store`: `useAuthStore`, `useTransactionStore`
- Store interface defined directly above the `create<T>()` call
- Interface name matches store export without `use` prefix: `AuthStore`, `TransactionStore`

## Code Style

**Formatting:**
- No Prettier or ESLint config files detected — formatting is manually consistent
- Vertical alignment of related object values using spaces (not tabs) for readability:
  ```typescript
  // src/constants/colors.ts
  export const colors = {
    primary:     '#6B9080',
    bg:          '#F6FFF8',
    bgDark:      '#1A2628',
  }
  ```
- Same alignment pattern applied to interface properties:
  ```typescript
  // src/store/authStore.ts
  interface AuthStore {
    isAuthenticated:  boolean
    hasPin:           boolean
    biometricEnabled: boolean
  }
  ```
- No trailing semicolons on object/array literal blocks (TypeScript style, no ASI issues)
- Single quotes for all string literals

**TypeScript:**
- Strict mode enabled (`"strict": true` in `tsconfig.json`)
- Explicit return types on exported async functions: `Promise<void>`
- Generic type parameters on DB queries: `db.getFirstAsync<{ total: number }>(...)`
- `as const` used on literal arrays to derive union types from their values
- `interface` used for object shapes (stores); `type` used for derived union types

## Import Organization

**Order:**
1. External packages (e.g., `expo-sqlite`, `zustand`)
2. Internal modules using relative paths (e.g., `../db/database`, `./schema`)

**Path Aliases:**
- No path aliases configured — all internal imports use relative paths (`../`, `./`)

**Example:**
```typescript
// src/store/transactionStore.ts
import { create } from 'zustand'
import { getDb } from '../db/database'
```

## Error Handling

**Patterns:**
- Guard clauses with thrown `Error` objects for uninitialised state:
  ```typescript
  // src/db/database.ts
  export function getDb(): SQLite.SQLiteDatabase {
    if (!_db) {
      throw new Error('Database not initialised. Call initDatabase() first.')
    }
    return _db
  }
  ```
- Nullish coalescing for safe default values from DB results:
  ```typescript
  set({ gardenTotal: row?.total ?? 0 })
  set({ stackCount: row?.count ?? 0 })
  ```
- No try/catch blocks present in current source — errors propagate to caller

## Comments

**File-level comments:**
- Every source file starts with a `// src/path/to/file.ts` path comment on line 1
- Followed by a brief one-line description of the module's purpose

**Inline comments:**
- Used to annotate design intent on constants (color semantics, font purpose):
  ```typescript
  primary: '#6B9080', // Sage Green — actions, FAB, active states
  ```
- SQL query comments use plain English with domain vocabulary:
  ```typescript
  // Recent Blooms — last 3 confirmed, no failed
  // Promote stale processing transactions into The Stack (run every 60s)
  ```
- JSDoc used sparingly — one example for `logout()` in authStore:
  ```typescript
  /** Clears session — PIN required on next open. Does NOT delete the PIN. */
  logout: () => void
  ```

**When to Comment:**
- Explain non-obvious constants (color hex values, timing thresholds)
- Clarify business rules that aren't apparent from the code (e.g., "Does NOT delete the PIN")
- Annotate SQL pragmas and migration intent

## Function Design

**Size:** Functions are kept small and single-purpose. DB refresh actions are each 4-6 lines.

**Parameters:** Prefer single typed parameters. Setters accept one value:
```typescript
setAuthenticated: (val: boolean) => void
```

**Return Values:**
- Async DB operations return `Promise<void>` and write results via Zustand `set()`
- Synchronous getters either return typed values or throw

## Module Design

**Exports:**
- Named exports preferred throughout — no default exports except React components (`App.tsx`, `index.ts`)
- Constants exported as named `const` objects from their module

**Barrel Files:**
- No barrel `index.ts` files within `src/` — consumers import directly from the specific module file

## Domain Vocabulary

The codebase uses consistent domain-specific naming that must be preserved:
- **Garden** — the monthly spending dashboard view
- **The Stack** — list of unresolved/processing transactions
- **Blooms** — successfully completed transactions (especially recent ones)
- **Entries** — individual transactions (`entry_type`: `'upi'` | `'cash'`)

---

*Convention analysis: 2026-04-12*
