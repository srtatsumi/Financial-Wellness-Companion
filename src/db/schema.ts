// src/db/schema.ts
// Full SQLite schema for Financial Wellness Companion

export const SCHEMA_VERSION = 1

export const CREATE_SCHEMA_VERSION_TABLE = `
  CREATE TABLE IF NOT EXISTS schema_version (
    version INTEGER
  );
`

export const CREATE_TRANSACTIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS transactions (
    id                TEXT PRIMARY KEY,
    entry_type        TEXT NOT NULL,
    recipient_upi_id  TEXT,
    recipient_name    TEXT NOT NULL,
    amount            REAL NOT NULL,
    note              TEXT,
    upi_app           TEXT,
    status            TEXT NOT NULL,
    category          TEXT,
    created_at        INTEGER NOT NULL,
    updated_at        INTEGER NOT NULL,
    tx_ref_id         TEXT,
    upi_response_code TEXT,
    in_stack          INTEGER DEFAULT 0,
    cash_date         TEXT
  );
`

// All DDL statements in migration order
export const ALL_MIGRATIONS: string[] = [
  CREATE_SCHEMA_VERSION_TABLE,
  CREATE_TRANSACTIONS_TABLE,
]

// Useful query constants
export const QUERIES = {
  // Garden confirmed total for a given month ('YYYY-MM')
  gardenTotalForMonth: (yearMonth: string) => `
    SELECT COALESCE(SUM(amount), 0) AS total
    FROM transactions
    WHERE status = 'success'
    AND strftime('%Y-%m', datetime(created_at, 'unixepoch')) = '${yearMonth}';
  `,

  // Stack badge count
  stackCount: `
    SELECT COUNT(*) AS count FROM transactions WHERE in_stack = 1;
  `,

  // Recent Blooms — last 3 confirmed, no failed
  recentBlooms: `
    SELECT * FROM transactions
    WHERE status = 'success'
    ORDER BY created_at DESC LIMIT 3;
  `,

  // Promote stale processing transactions into The Stack (run every 60s)
  promoteStaleToStack: `
    UPDATE transactions
    SET in_stack = 1, updated_at = strftime('%s','now')
    WHERE status = 'processing'
    AND in_stack = 0
    AND (strftime('%s','now') - created_at) > 300;
  `,

  // History filters
  historyAll:    `SELECT * FROM transactions WHERE status != 'processing' ORDER BY created_at DESC;`,
  historyUpi:    `SELECT * FROM transactions WHERE entry_type = 'upi' AND status = 'success' ORDER BY created_at DESC;`,
  historyCash:   `SELECT * FROM transactions WHERE entry_type = 'cash' ORDER BY created_at DESC;`,
  historyFailed: `SELECT * FROM transactions WHERE status = 'failed' ORDER BY created_at DESC;`,
} as const
