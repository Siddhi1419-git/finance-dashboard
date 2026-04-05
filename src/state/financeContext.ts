import { createContext, useContext } from 'react'
import type {
  FinanceRole,
  FinanceState,
  SortDirection,
  SortField,
  Transaction,
  TransactionFilters,
  TransactionType,
} from './financeTypes'

export type FinanceContextValue = {
  state: FinanceState
  visibleTransactions: Transaction[]
  allTransactions: Transaction[]
  canEdit: boolean
  setRole: (role: FinanceRole) => void
  setFilters: (filters: TransactionFilters) => void
  upsertTransaction: (tx: Transaction) => void
  deleteTransaction: (id: string) => void
  resetToMockData: () => void
  refreshFromApi: () => Promise<boolean>
  updateSort: (sortField: SortField, sortDirection: SortDirection) => void
  updateTypeFilter: (type: 'all' | TransactionType) => void
  updateCategoryFilter: (category: 'all' | string) => void
  updateQuery: (query: string) => void
}

export const FinanceContext = createContext<FinanceContextValue | undefined>(undefined)

export function useFinance() {
  const ctx = useContext(FinanceContext)
  if (!ctx) throw new Error('useFinance must be used within FinanceProvider')
  return ctx
}

