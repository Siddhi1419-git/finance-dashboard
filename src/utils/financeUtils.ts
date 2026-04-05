import type { SortDirection, SortField, Transaction, TransactionType } from '../state/financeTypes'

export const INITIAL_BALANCE = 10000

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatSignedAmount(tx: Transaction) {
  const signed = tx.type === 'expense' ? -tx.amount : tx.amount
  const abs = formatCurrency(Math.abs(signed))
  return tx.type === 'expense' ? `-${abs}` : `+${abs}`
}

export function formatCompactNumber(amount: number) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 0,
  }).format(amount)
}

export function getMonthKey(isoDate: string) {
  // isoDate: YYYY-MM-DD
  const [y, m] = isoDate.split('-')
  return `${y}-${m}`
}

export function monthLabel(isoMonthKey: string) {
  const [y, m] = isoMonthKey.split('-')
  const dt = new Date(Number(y), Number(m) - 1, 1)
  return dt.toLocaleString(undefined, { month: 'short' }) + ` ${y}`
}

export function getLastNMonthKeys(n: number, now = new Date()) {
  const keys: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    keys.push(`${y}-${m}`)
  }
  return keys
}

export function computeBalanceTrend(transactions: Transaction[], initialBalance: number, months = 6) {
  const now = new Date()
  const monthKeys = getLastNMonthKeys(months, now)

  const expensesByMonth = new Map<string, number>()
  const incomeByMonth = new Map<string, number>()

  for (const tx of transactions) {
    const key = getMonthKey(tx.date)
    if (!monthKeys.includes(key)) continue
    const map = tx.type === 'expense' ? expensesByMonth : incomeByMonth
    map.set(key, (map.get(key) ?? 0) + tx.amount)
  }

  let balance = initialBalance
  const points = monthKeys.map((key) => {
    const income = incomeByMonth.get(key) ?? 0
    const expense = expensesByMonth.get(key) ?? 0
    balance += income - expense
    return { monthKey: key, label: monthLabel(key), balance, income, expense }
  })

  return points
}

export function computeExpensesByCategory(transactions: Transaction[]) {
  const totals = new Map<string, number>()
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue
    totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amount)
  }
  return [...totals.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total)
}

export function computeTotalIncomeExpense(transactions: Transaction[]) {
  let income = 0
  let expense = 0
  for (const tx of transactions) {
    if (tx.type === 'income') income += tx.amount
    else expense += tx.amount
  }
  return { income, expense }
}

export function getTxSign(type: TransactionType) {
  return type === 'expense' ? -1 : 1
}

export function compareValues(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b))
}

export function sortTransactions(
  txs: Transaction[],
  sortField: SortField,
  sortDirection: SortDirection,
) {
  const factor = sortDirection === 'asc' ? 1 : -1
  return [...txs].sort((a, b) => {
    if (sortField === 'date') {
      return factor * a.date.localeCompare(b.date)
    }
    if (sortField === 'amount') {
      return factor * compareValues(a.amount, b.amount)
    }
    return factor * compareValues(a.category, b.category)
  })
}

export function isTxMatchesQuery(tx: Transaction, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const haystack = [tx.category, tx.memo ?? '', tx.type, tx.date].join(' ').toLowerCase()
  return haystack.includes(q)
}

/** Inclusive range on ISO dates (YYYY-MM-DD). Empty `from` / `to` means open-ended. */
export function isTxInDateRange(isoDate: string, from: string, to: string) {
  if (from && isoDate < from) return false
  if (to && isoDate > to) return false
  return true
}

export function groupLabelForMonth(isoDate: string) {
  const [y, m] = isoDate.split('-')
  const dt = new Date(Number(y), Number(m) - 1, 1)
  return dt.toLocaleString(undefined, { month: 'long', year: 'numeric' })
}

