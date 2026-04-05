import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import type { ReactNode } from 'react'
import { fetchTransactionsFromApi } from '../api/mockFinanceApi'
import { getMockTransactions } from '../data/mockData.ts'
import type { FinanceAction, FinanceRole, FinanceState, Transaction, TransactionFilters } from './financeTypes'
import { isTxInDateRange, isTxMatchesQuery, sortTransactions } from '../utils/financeUtils'
import { FinanceContext } from './financeContext'
import type { FinanceContextValue } from './financeContext'

const STORAGE_KEY = 'finance-dashboard:v1'

function makeDefaultFilters(): TransactionFilters {
  return {
    query: '',
    type: 'all',
    category: 'all',
    sortField: 'date',
    sortDirection: 'desc',
    dateFrom: '',
    dateTo: '',
    groupBy: 'none',
  }
}

function normalizeFilters(partial: Partial<TransactionFilters> | undefined): TransactionFilters {
  const d = makeDefaultFilters()
  if (!partial) return d
  const g = partial.groupBy
  return {
    ...d,
    ...partial,
    groupBy: g === 'month' || g === 'category' || g === 'none' ? g : d.groupBy,
    dateFrom: typeof partial.dateFrom === 'string' ? partial.dateFrom : d.dateFrom,
    dateTo: typeof partial.dateTo === 'string' ? partial.dateTo : d.dateTo,
  }
}

function safeParseJSON<T>(value: string): T | null {
  try {
    return JSON.parse(value) as T
  } catch {
    return null
  }
}

function loadPersistedState(): Partial<FinanceState> | null {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) return null

  const parsed = safeParseJSON<{
    role?: FinanceRole
    transactions?: Transaction[]
    filters?: Partial<TransactionFilters>
    lastSyncedAt?: number | null
  }>(raw)
  if (!parsed) return null

  return {
    role: parsed.role,
    transactions: parsed.transactions,
    filters: normalizeFilters(parsed.filters),
    lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : undefined,
  }
}

function buildInitialState(): FinanceState {
  const persisted = loadPersistedState()
  const txs = persisted?.transactions
  const hasTx = Array.isArray(txs) && txs.length > 0

  return {
    role: persisted?.role ?? 'viewer',
    transactions: hasTx ? txs! : [],
    filters: persisted?.filters ?? makeDefaultFilters(),
    transactionsLoading: !hasTx,
    transactionsError: null,
    lastSyncedAt: typeof persisted?.lastSyncedAt === 'number' ? persisted.lastSyncedAt : null,
  }
}

function financeReducer(state: FinanceState, action: FinanceAction): FinanceState {
  switch (action.type) {
    case 'SET_ROLE':
      return { ...state, role: action.role }
    case 'SET_FILTERS':
      return { ...state, filters: action.filters }
    case 'RESET_DATA':
      return {
        ...state,
        transactions: action.transactions,
        transactionsLoading: false,
        transactionsError: null,
        lastSyncedAt: Date.now(),
      }
    case 'SET_TX_UI':
      return {
        ...state,
        transactionsLoading: action.loading ?? state.transactionsLoading,
        transactionsError: action.error !== undefined ? action.error : state.transactionsError,
        lastSyncedAt: action.lastSyncedAt !== undefined ? action.lastSyncedAt : state.lastSyncedAt,
      }
    case 'UPSERT_TRANSACTION': {
      if (state.role !== 'admin') return state
      const exists = state.transactions.some((t) => t.id === action.tx.id)
      return {
        ...state,
        transactions: exists
          ? state.transactions.map((t) => (t.id === action.tx.id ? action.tx : t))
          : [...state.transactions, action.tx],
      }
    }
    case 'DELETE_TRANSACTION': {
      if (state.role !== 'admin') return state
      return { ...state, transactions: state.transactions.filter((t) => t.id !== action.id) }
    }
    default:
      return state
  }
}

export default function FinanceProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(financeReducer, undefined, buildInitialState)
  const abortRef = useRef<AbortController | null>(null)

  const visibleTransactions = useMemo(() => {
    const f = state.filters

    const filtered = state.transactions.filter((tx) => {
      if (!isTxMatchesQuery(tx, f.query)) return false
      if (f.type !== 'all' && tx.type !== f.type) return false
      if (f.category !== 'all' && tx.category !== f.category) return false
      if (!isTxInDateRange(tx.date, f.dateFrom, f.dateTo)) return false
      return true
    })

    return sortTransactions(filtered, f.sortField, f.sortDirection)
  }, [state.transactions, state.filters])

  const refreshFromApi = useCallback(async (): Promise<boolean> => {
    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac

    dispatch({ type: 'SET_TX_UI', loading: true, error: null })
    try {
      const rows = await fetchTransactionsFromApi({ signal: ac.signal })
      dispatch({ type: 'RESET_DATA', transactions: rows })
      return true
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false
      const message = e instanceof Error ? e.message : 'Could not load data.'
      dispatch({ type: 'SET_TX_UI', loading: false, error: message })
      return false
    }
  }, [])

  useEffect(() => {
    if (state.transactions.length > 0) return

    let cancelled = false
    const ac = new AbortController()
    abortRef.current = ac

    dispatch({ type: 'SET_TX_UI', loading: true, error: null })
    ;(async () => {
      try {
        const rows = await fetchTransactionsFromApi({ signal: ac.signal })
        if (!cancelled) dispatch({ type: 'RESET_DATA', transactions: rows })
      } catch (e) {
        if (cancelled || (e instanceof DOMException && e.name === 'AbortError')) return
        if (!cancelled) {
          // Same dataset as the mock API; keeps the app usable if the simulated request fails.
          dispatch({ type: 'RESET_DATA', transactions: getMockTransactions() })
        }
      }
    })()

    return () => {
      cancelled = true
      ac.abort()
    }
  }, [state.transactions.length])

  const value: FinanceContextValue = useMemo(
    () => ({
      state,
      visibleTransactions,
      allTransactions: state.transactions,
      canEdit: state.role === 'admin',
      setRole: (role) => dispatch({ type: 'SET_ROLE', role }),
      setFilters: (filters) => dispatch({ type: 'SET_FILTERS', filters }),
      upsertTransaction: (tx) => dispatch({ type: 'UPSERT_TRANSACTION', tx }),
      deleteTransaction: (id) => dispatch({ type: 'DELETE_TRANSACTION', id }),
      resetToMockData: () => dispatch({ type: 'RESET_DATA', transactions: getMockTransactions() }),
      refreshFromApi,
      updateSort: (sortField, sortDirection) =>
        dispatch({
          type: 'SET_FILTERS',
          filters: { ...state.filters, sortField, sortDirection },
        }),
      updateTypeFilter: (type) =>
        dispatch({
          type: 'SET_FILTERS',
          filters: { ...state.filters, type },
        }),
      updateCategoryFilter: (category) =>
        dispatch({
          type: 'SET_FILTERS',
          filters: { ...state.filters, category },
        }),
      updateQuery: (query) =>
        dispatch({
          type: 'SET_FILTERS',
          filters: { ...state.filters, query },
        }),
    }),
    [state, visibleTransactions, refreshFromApi],
  )

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        role: state.role,
        transactions: state.transactions,
        filters: state.filters,
        lastSyncedAt: state.lastSyncedAt,
      }),
    )
  }, [state.role, state.transactions, state.filters, state.lastSyncedAt])

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
}
