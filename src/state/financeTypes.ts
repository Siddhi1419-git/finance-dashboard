export type FinanceRole = 'viewer' | 'admin'
export type TransactionType = 'income' | 'expense'

export type Transaction = {
  id: string
  date: string // ISO date string (YYYY-MM-DD)
  amount: number // positive number; sign is derived from `type`
  category: string
  type: TransactionType
  memo?: string
}

export type SortField = 'date' | 'amount' | 'category'
export type SortDirection = 'asc' | 'desc'
export type GroupBy = 'none' | 'month' | 'category'

export type TransactionFilters = {
  query: string
  type: 'all' | TransactionType
  category: 'all' | string
  sortField: SortField
  sortDirection: SortDirection
  dateFrom: string
  dateTo: string
  groupBy: GroupBy
}

export type FinanceState = {
  role: FinanceRole
  transactions: Transaction[]
  filters: TransactionFilters
  transactionsLoading: boolean
  transactionsError: string | null
  lastSyncedAt: number | null
}

export type FinanceAction =
  | { type: 'SET_ROLE'; role: FinanceRole }
  | { type: 'SET_FILTERS'; filters: TransactionFilters }
  | { type: 'UPSERT_TRANSACTION'; tx: Transaction }
  | { type: 'DELETE_TRANSACTION'; id: string }
  | { type: 'RESET_DATA'; transactions: Transaction[] }
  | { type: 'SET_TX_UI'; loading?: boolean; error?: string | null; lastSyncedAt?: number | null }

