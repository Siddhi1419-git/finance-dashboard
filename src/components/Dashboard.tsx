import { useMemo } from 'react'
import { Line, Pie } from 'react-chartjs-2'
import {
  ArcElement,
  Chart as ChartJS,
  Legend,
  LinearScale,
  PointElement,
  Tooltip,
  LineElement,
  CategoryScale,
} from 'chart.js'
import { useFinance } from '../state/financeContext'
import { useTheme } from '../theme/themeContext'
import { useToast } from '../toast/toastContext'
import { INITIAL_BALANCE, computeBalanceTrend, computeExpensesByCategory, computeTotalIncomeExpense, formatCurrency } from '../utils/financeUtils'
import { readChartTheme } from '../utils/chartTheme'
import Insights from './Insights.tsx'
import Transactions from './Transactions.tsx'
import RoleSwitcher from './RoleSwitcher.tsx'
import ThemeToggle from './ThemeToggle.tsx'

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
)

function ChartEmptyState({ title }: { title: string }) {
  return (
    <div className="hintCard">
      <div className="sectionTitle" style={{ marginBottom: 8 }}>
        {title}
      </div>
      <div className="muted">
        Nothing to chart here yet—try relaxing filters, or add a few rows while you are in Admin mode.
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { state, allTransactions, canEdit, resetToMockData, refreshFromApi } = useFinance()
  const { resolved } = useTheme()
  const { pushToast } = useToast()

  const handleSync = async () => {
    const ok = await refreshFromApi()
    if (ok) pushToast('Synced—the numbers match the latest fetch.', 'success')
  }

  const handleReset = () => {
    if (!window.confirm('Replace your current list with the demo dataset? This cannot be undone.')) return
    resetToMockData()
    pushToast('Demo data restored.', 'success')
  }

  const totals = useMemo(() => computeTotalIncomeExpense(allTransactions), [allTransactions])
  const totalBalance = INITIAL_BALANCE + totals.income - totals.expense

  const trend = useMemo(() => computeBalanceTrend(allTransactions, INITIAL_BALANCE, 6), [allTransactions])
  const expensesByCat = useMemo(() => computeExpensesByCategory(allTransactions), [allTransactions])
  const topCats = expensesByCat.slice(0, 6)

  const lineData = useMemo(() => {
    void resolved
    const skin = readChartTheme()
    return {
      labels: trend.map((p) => p.label),
      datasets: [
        {
          label: 'Balance',
          data: trend.map((p) => p.balance),
          borderColor: skin.line,
          backgroundColor: skin.lineFill,
          pointBackgroundColor: skin.line,
          pointBorderColor: skin.pointBorder,
          pointRadius: 3,
          borderWidth: 2,
          tension: 0.25,
        },
      ],
    }
  }, [trend, resolved])

  const pieData = useMemo(() => {
    void resolved
    const skin = readChartTheme()
    const labels = topCats.map((c) => c.category)
    const data = topCats.map((c) => c.total)
    const colors = [
      'rgba(170, 59, 255, 0.9)',
      'rgba(34, 197, 94, 0.85)',
      'rgba(59, 130, 246, 0.85)',
      'rgba(245, 158, 11, 0.85)',
      'rgba(236, 72, 153, 0.8)',
      'rgba(148, 163, 184, 0.85)',
    ]
    return {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors.slice(0, Math.max(1, labels.length)),
          borderColor: skin.pieBorder,
          borderWidth: 1,
        },
      ],
    }
  }, [topCats, resolved])

  const lineOptions = useMemo(() => {
    void resolved
    const skin = readChartTheme()
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 480 },
      plugins: { legend: { display: false } },
      scales: {
        x: {
          ticks: { color: skin.tick },
          grid: { color: skin.grid },
        },
        y: {
          ticks: {
            color: skin.tick,
            callback: (v: string | number) => formatCurrency(Number(v)).replace('.00', ''),
          },
          grid: { color: skin.grid },
        },
      },
    }
  }, [resolved])

  const pieOptions = useMemo(() => {
    void resolved
    const skin = readChartTheme()
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 480 },
      plugins: {
        legend: {
          position: 'bottom' as const,
          labels: { color: skin.tick, boxWidth: 12 },
        },
        tooltip: { callbacks: { label: (ctx: { label?: string; parsed: number }) => `${ctx.label}: ${formatCurrency(Number(ctx.parsed))}` } },
      },
    }
  }, [resolved])

  const bootstrapping = state.transactionsLoading && allTransactions.length === 0

  return (
    <>
      <a href="#main-content" className="skipLink">
        Skip to main content
      </a>
      <div className="appShell" id="main-content">
      <div className="pageHeader">
        <div className="brand">
          <h1 className="brandTitle">Finance Dashboard</h1>
          <p className="brandSubtitle">
            A compact snapshot of cashflow—flip to Admin if you want to edit, or stay as Viewer to explore read-only.
          </p>
        </div>
        <div className="btnRow" style={{ alignItems: 'flex-start' }}>
          <ThemeToggle />
          <RoleSwitcher />
          <button
            className="btn"
            type="button"
            onClick={() => void handleSync()}
            disabled={state.transactionsLoading}
            title="Pull the latest mock dataset (simulated delay)"
          >
            {state.transactionsLoading && allTransactions.length > 0 ? 'Syncing…' : 'Sync data'}
          </button>
          <button className="btn" onClick={handleReset} disabled={!canEdit} title={!canEdit ? 'Viewer is read-only' : 'Restore the built-in sample data'}>
            Reset
          </button>
        </div>
      </div>

      {state.transactionsError ? (
        <div className="syncBanner" role="alert">
          <span>
            <strong>Could not sync.</strong> {state.transactionsError}
          </span>
          <button className="btn btnPrimary" type="button" onClick={() => void handleSync()} disabled={state.transactionsLoading}>
            Retry
          </button>
        </div>
      ) : null}

      {bootstrapping ? (
        <div className="loadingGrid" aria-busy="true" aria-label="Loading dashboard">
          <div className="summaryGrid">
            <div className="skeleton skeletonCard" />
            <div className="skeleton skeletonCard" />
            <div className="skeleton skeletonCard" />
          </div>
          <div className="chartsGrid">
            <div className="skeleton skeletonChart" />
            <div className="skeleton skeletonChart" />
          </div>
          <div className="card cardPad">
            <div className="skeleton skeletonLine" style={{ width: '40%', marginBottom: 12 }} />
            <div className="skeleton skeletonLine" style={{ width: '92%' }} />
            <div className="skeleton skeletonLine" style={{ width: '88%', marginTop: 10 }} />
          </div>
        </div>
      ) : (
        <>
          <div className="summaryGrid" aria-label="Financial summary">
            <div className="card cardPad">
              <div className="summaryMetric">
                <div className="summaryLabel">Total Balance</div>
                <div className="summaryValue">{formatCurrency(totalBalance)}</div>
                <div className="summaryHint">Starting {formatCurrency(INITIAL_BALANCE)} + net flow</div>
              </div>
            </div>
            <div className="card cardPad">
              <div className="summaryMetric">
                <div className="summaryLabel">Income</div>
                <div className="summaryValue">{formatCurrency(totals.income)}</div>
                <div className="summaryHint">All income transactions</div>
              </div>
            </div>
            <div className="card cardPad">
              <div className="summaryMetric">
                <div className="summaryLabel">Expenses</div>
                <div className="summaryValue">{formatCurrency(totals.expense)}</div>
                <div className="summaryHint">All expense transactions</div>
              </div>
            </div>
          </div>

          <div className="chartsGrid">
            <div className="card cardPad">
              <div className="sectionTitle">Balance Trend</div>
              {allTransactions.length === 0 ? (
                <ChartEmptyState title="Balance Trend" />
              ) : (
                <div style={{ height: 280 }}>
                  <Line key={resolved} data={lineData} options={lineOptions} />
                </div>
              )}
            </div>

            <div className="card cardPad">
              <div className="sectionTitle">Spending Breakdown</div>
              {topCats.length === 0 ? (
                <ChartEmptyState title="Spending Breakdown" />
              ) : (
                <div style={{ height: 280 }}>
                  <Pie key={resolved} data={pieData} options={pieOptions} />
                </div>
              )}
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <Insights />
          </div>

          <div style={{ marginTop: 12 }}>
            <Transactions />
          </div>
        </>
      )}
    </div>
    </>
  )
}
