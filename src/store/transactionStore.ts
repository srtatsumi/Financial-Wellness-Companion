// src/store/transactionStore.ts
import { create } from 'zustand'
import { getDb } from '../db/database'

export interface Transaction {
  id:                string
  entry_type:        'upi' | 'cash'
  recipient_upi_id:  string | null
  recipient_name:    string
  amount:            number
  note:              string | null
  upi_app:           string | null
  status:            'processing' | 'success' | 'failed' | 'unknown'
  category:          string | null
  created_at:        number
  updated_at:        number
  tx_ref_id:         string | null
  upi_response_code: string | null
  in_stack:          0 | 1
  cash_date:         string | null
}

interface TransactionStore {
  gardenTotal:   number
  stackCount:    number
  recentBlooms:  Transaction[]
  refreshGardenTotal:  () => Promise<void>
  refreshStackCount:   () => Promise<void>
  refreshRecentBlooms: () => Promise<void>
}

function currentYearMonth(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

export const useTransactionStore = create<TransactionStore>((set) => ({
  gardenTotal:  0,
  stackCount:   0,
  recentBlooms: [],

  refreshGardenTotal: async () => {
    const db = getDb()
    const ym = currentYearMonth()
    const row = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM transactions
       WHERE status = 'success'
       AND strftime('%Y-%m', datetime(created_at, 'unixepoch')) = ?;`,
      ym
    )
    set({ gardenTotal: row?.total ?? 0 })
  },

  refreshStackCount: async () => {
    const db = getDb()
    const row = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) AS count FROM transactions WHERE in_stack = 1;`
    )
    set({ stackCount: row?.count ?? 0 })
  },

  refreshRecentBlooms: async () => {
    const db = getDb()
    const rows = await db.getAllAsync<Transaction>(
      `SELECT * FROM transactions
       WHERE status = 'success'
       ORDER BY created_at DESC LIMIT 3;`
    )
    set({ recentBlooms: rows })
  },
}))
