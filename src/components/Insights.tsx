import { useMemo } from 'react'
import { useFinance } from '../state/financeContext'
import {
  computeExpensesByCategory,
  formatCurrency,
  getLastNMonthKeys,
  getMonthKey,
  monthLabel,
} from '../utils/financeUtils'

function pctChange(current: number, previous: number) {
  if (previous === 0) return null
  return (current - previous) / previous
}

export default function Insights() {
  const { allTransactions } = useFinance()

  const insight = useMemo(() => {
    const expensesByCat = computeExpensesByCategory(allTransactions)
    const topCategory = expensesByCat[0]?.category ?? null
    const topCategoryAmount = expensesByCat[0]?.total ?? 0

    const [prevKey, currentKey] = getLastNMonthKeys(2)
    const currentExpenses = allTransactions
      .filter((tx) => tx.type === 'expense' && getMonthKey(tx.date) === currentKey)
      .reduce((sum, tx) => sum + tx.amount, 0)
    const prevExpenses = allTransactions
      .filter((tx) => tx.type === 'expense' && getMonthKey(tx.date) === prevKey)
      .reduce((sum, tx) => sum + tx.amount, 0)

    const currentIncome = allTransactions
      .filter((tx) => tx.type === 'income' && getMonthKey(tx.date) === currentKey)
      .reduce((sum, tx) => sum + tx.amount, 0)
    const netThisMonth = currentIncome - currentExpenses

    const pct = pctChange(currentExpenses, prevExpenses)
    const observation =
      prevExpenses === 0
        ? 'Not enough history to compare month-over-month spending.'
        : pct === null
          ? 'Spending comparison is unavailable for the current dataset.'
          : pct >= 0
            ? `Spending increased by ${Math.round(pct * 100)}% vs ${monthLabel(prevKey)}.`
            : `Spending decreased by ${Math.abs(Math.round(pct * 100))}% vs ${monthLabel(prevKey)}.`

    return {
      topCategory,
      topCategoryAmount,
      currentKey,
      prevKey,
      currentExpenses,
      prevExpenses,
      netThisMonth,
      observation,
    }
  }, [allTransactions])

  if (allTransactions.length === 0) {
    return (
      <div className="card cardPad">
        <div className="sectionTitle">Insights</div>
        <div className="muted">Add transactions to see insights.</div>
      </div>
    )
  }

  return (
    <div className="card cardPad">
      <div className="sectionTitle">Insights</div>
      <div className="summaryGrid" style={{ marginTop: 0 }}>
        <div className="summaryMetric">
          <div className="summaryLabel">Highest Spending Category</div>
          <div className="summaryValue">{insight.topCategory ? insight.topCategory : '—'}</div>
          <div className="summaryHint">{formatCurrency(insight.topCategoryAmount)} this period</div>
        </div>

        <div className="summaryMetric">
          <div className="summaryLabel">Monthly Comparison</div>
          <div className="summaryValue">
            {formatCurrency(insight.currentExpenses)}{' '}
            <span className="muted" style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-h)' }}>
              vs {formatCurrency(insight.prevExpenses)}
            </span>
          </div>
          <div className="summaryHint">{monthLabel(insight.currentKey)}</div>
        </div>

        <div className="summaryMetric">
          <div className="summaryLabel">Net Cashflow (This Month)</div>
          <div className="summaryValue" style={{ color: insight.netThisMonth >= 0 ? 'var(--positive)' : 'var(--negative)' }}>
            {formatCurrency(insight.netThisMonth)}
          </div>
          <div className="summaryHint">Income minus expenses</div>
        </div>
      </div>

      <div style={{ marginTop: 12 }} className="muted">
        {insight.observation}
      </div>
    </div>
  )
}

