// src/db/database.ts
// Initialises the SQLite database on app launch and exposes a singleton getter.

import * as SQLite from 'expo-sqlite'
import { ALL_MIGRATIONS, SCHEMA_VERSION } from './schema'

const DB_NAME = 'fwc.db'

let _db: SQLite.SQLiteDatabase | null = null

export function getDb(): SQLite.SQLiteDatabase {
  if (!_db) {
    throw new Error('Database not initialised. Call initDatabase() first.')
  }
  return _db
}

export async function initDatabase(): Promise<void> {
  _db = await SQLite.openDatabaseAsync(DB_NAME)

  // Enable WAL mode for better concurrent read performance
  await _db.execAsync('PRAGMA journal_mode = WAL;')

  // Run all DDL migrations
  for (const statement of ALL_MIGRATIONS) {
    await _db.execAsync(statement)
  }

  // Write schema version if not already present
  const row = await _db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_version LIMIT 1;'
  )
  if (!row) {
    await _db.runAsync(
      'INSERT INTO schema_version (version) VALUES (?);',
      SCHEMA_VERSION
    )
  }
}
