import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFinance } from '../state/financeContext'
import { useToast } from '../toast/toastContext'
import type { Transaction, TransactionType } from '../state/financeTypes'
import { exportTransactionsCsv, exportTransactionsJson } from '../utils/exportUtils'
import { formatCurrency, getMonthKey, groupLabelForMonth } from '../utils/financeUtils'

function formatDate(iso: string) {
  const dt = new Date(iso + 'T00:00:00')
  return dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' })
}

function getSignedAmount(tx: Transaction) {
  return tx.type === 'expense' ? -tx.amount : tx.amount
}

function generateId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

type ModalMode = 'add' | 'edit'

type TxDraft = {
  id?: string
  date: string
  amount: string
  category: string
  type: TransactionType
  memo: string
}

function TransactionModal({
  mode,
  initial,
  onClose,
  onSave,
}: {
  mode: ModalMode
  initial: Transaction | null
  onClose: () => void
  onSave: (tx: Transaction) => void
}) {
  const dateRef = useRef<HTMLInputElement>(null)

  useLayoutEffect(() => {
    dateRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const [draft, setDraft] = useState<TxDraft>(() => {
    if (mode === 'edit' && initial) {
      return {
        id: initial.id,
        date: initial.date,
        amount: String(initial.amount),
        category: initial.category,
        type: initial.type,
        memo: initial.memo ?? '',
      }
    }
    return {
      date: new Date().toISOString().slice(0, 10),
      amount: '',
      category: '',
      type: 'expense',
      memo: '',
    }
  })
  const [error, setError] = useState<string | null>(null)

  const submit = () => {
    setError(null)
    if (!draft.date) return setError('Date is required.')

    const amountNum = Number(draft.amount)
    if (!Number.isFinite(amountNum) || amountNum <= 0) return setError('Amount must be a positive number.')
    const category = draft.category.trim()
    if (!category) return setError('Category is required.')

    onSave({
      id: draft.id ?? generateId(),
      date: draft.date,
      amount: amountNum,
      category,
      type: draft.type,
      memo: draft.memo.trim() || undefined,
    })
    onClose()
  }

  return (
    <div
      className="modalBackdrop"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'add' ? 'Add transaction' : 'Edit transaction'}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal">
        <div className="modalHeader modalHeaderRow">
          <div className="modalTitle">{mode === 'add' ? 'Add transaction' : 'Edit transaction'}</div>
          <button type="button" className="iconBtn" onClick={onClose} aria-label="Close dialog">
            ×
          </button>
        </div>

        <div className="modalBody">
          <div className="controlsRow" style={{ marginBottom: 0 }}>
            <div className="field" style={{ minWidth: 180 }}>
              <div className="label">Date</div>
              <input
                ref={dateRef}
                className="input"
                type="date"
                value={draft.date}
                onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
              />
            </div>

            <div className="field" style={{ minWidth: 180 }}>
              <div className="label">Amount</div>
              <input
                className="input"
                inputMode="decimal"
                placeholder="e.g. 125.50"
                value={draft.amount}
                onChange={(e) => setDraft((d) => ({ ...d, amount: e.target.value }))}
              />
            </div>

            <div className="field" style={{ minWidth: 180 }}>
              <div className="label">Type</div>
              <select
                className="select"
                value={draft.type}
                onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value as TransactionType }))}
              >
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
          </div>

          <div className="field">
            <div className="label">Category</div>
            <input
              className="input"
              placeholder="Rent, Salary, Groceries..."
              value={draft.category}
              onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
            />
          </div>

          <div className="field">
            <div className="label">Memo (optional)</div>
            <input
              className="input"
              placeholder="Extra details..."
              value={draft.memo}
              onChange={(e) => setDraft((d) => ({ ...d, memo: e.target.value }))}
            />
          </div>

          {error ? (
            <div className="muted" style={{ color: 'var(--negative)' }}>
              {error}
            </div>
          ) : null}
        </div>

        <div className="modalFooter">
          <div className="btnRow">
            <button className="btn" onClick={onClose}>
              Cancel
            </button>
            <button className="btn btnPrimary" onClick={submit}>
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

type TxGroup = { key: string; label: string; rows: Transaction[] }

export default function Transactions() {
  const { pushToast } = useToast()
  const { state, visibleTransactions, allTransactions, canEdit, setFilters, upsertTransaction, deleteTransaction } =
    useFinance()

  const categories = useMemo(() => {
    const unique = new Set(allTransactions.map((tx) => tx.category))
    return [...unique].sort((a, b) => a.localeCompare(b))
  }, [allTransactions])

  const grouped = useMemo((): TxGroup[] | null => {
    const mode = state.filters.groupBy
    if (mode === 'none') return null

    const bucket = new Map<string, Transaction[]>()
    for (const tx of visibleTransactions) {
      const key = mode === 'month' ? getMonthKey(tx.date) : tx.category
      const arr = bucket.get(key)
      if (arr) arr.push(tx)
      else bucket.set(key, [tx])
    }

    const keys = [...bucket.keys()].sort((a, b) => {
      if (mode === 'month') return b.localeCompare(a)
      return a.localeCompare(b)
    })

    return keys.map((key) => ({
      key,
      label: mode === 'month' ? groupLabelForMonth(key) : key,
      rows: bucket.get(key)!,
    }))
  }, [visibleTransactions, state.filters.groupBy])

  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<ModalMode>('add')
  const [editingTx, setEditingTx] = useState<Transaction | null>(null)

  const openAdd = () => {
    setModalMode('add')
    setEditingTx(null)
    setModalOpen(true)
  }

  const openEdit = (tx: Transaction) => {
    setModalMode('edit')
    setEditingTx(tx)
    setModalOpen(true)
  }

  const clearFilters = () => {
    const hadActiveFilters =
      Boolean(state.filters.query.trim()) ||
      state.filters.type !== 'all' ||
      state.filters.category !== 'all' ||
      Boolean(state.filters.dateFrom) ||
      Boolean(state.filters.dateTo) ||
      state.filters.groupBy !== 'none'

    setFilters({
      ...state.filters,
      query: '',
      type: 'all',
      category: 'all',
      dateFrom: '',
      dateTo: '',
      groupBy: 'none',
    })

    if (hadActiveFilters) pushToast('Filters cleared.', 'notice')
  }

  const exportFilteredCsv = () => {
    exportTransactionsCsv(visibleTransactions)
    pushToast(`CSV downloaded (${visibleTransactions.length} row${visibleTransactions.length === 1 ? '' : 's'}).`, 'success')
  }

  const exportFilteredJson = () => {
    exportTransactionsJson(visibleTransactions)
    pushToast(`JSON downloaded (${visibleTransactions.length} row${visibleTransactions.length === 1 ? '' : 's'}).`, 'success')
  }

  const exportAllCsv = () => {
    exportTransactionsCsv(allTransactions, 'transactions-all.csv')
    pushToast(`Full export: ${allTransactions.length} row${allTransactions.length === 1 ? '' : 's'} to CSV.`, 'success')
  }

  const renderRow = (tx: Transaction, idx: number) => {
    const signed = getSignedAmount(tx)
    return (
      <tr key={tx.id} className="dataRow" style={{ animationDelay: `${Math.min(idx, 14) * 22}ms` }}>
        <td className="td">{formatDate(tx.date)}</td>
        <td className="td">
          <span
            className="pill"
            style={{
              background: tx.type === 'income' ? 'color-mix(in srgb, var(--positive) 14%, transparent)' : 'color-mix(in srgb, var(--accent) 12%, transparent)',
              borderColor: tx.type === 'income' ? 'color-mix(in srgb, var(--positive) 28%, transparent)' : 'color-mix(in srgb, var(--accent) 28%, transparent)',
              color: tx.type === 'income' ? 'var(--positive)' : 'var(--accent)',
            }}
          >
            {tx.type === 'income' ? 'Income' : 'Expense'}
          </span>
        </td>
        <td className={`td ${tx.type === 'income' ? 'amountPos' : 'amountNeg'}`}>{formatCurrency(signed)}</td>
        <td className="td">{tx.category}</td>
        <td className="td">{tx.memo ?? '—'}</td>
        {canEdit ? (
          <td className="td">
            <div className="btnRow">
              <button className="btn" onClick={() => openEdit(tx)} title="Edit transaction">
                Edit
              </button>
              <button
                className="btn btnDanger"
                onClick={() => {
                  const ok = window.confirm(`Remove this ${tx.type} (${tx.category})?`)
                  if (!ok) return
                  deleteTransaction(tx.id)
                  pushToast('Removed from your list.', 'notice')
                }}
                title="Delete transaction"
              >
                Delete
              </button>
            </div>
          </td>
        ) : null}
      </tr>
    )
  }

  return (
    <div className="card cardPad">
      <div className="sectionTitle">Transactions</div>

      <div className="controlsRow">
        <div className="field" style={{ minWidth: 240, flex: '1 1 240px' }}>
          <div className="label">Search</div>
          <input
            className="input"
            placeholder="Category, memo, date..."
            value={state.filters.query}
            onChange={(e) => setFilters({ ...state.filters, query: e.target.value })}
          />
        </div>

        <div className="field" style={{ minWidth: 150 }}>
          <div className="label">From</div>
          <input
            className="input"
            type="date"
            value={state.filters.dateFrom}
            onChange={(e) => setFilters({ ...state.filters, dateFrom: e.target.value })}
          />
        </div>

        <div className="field" style={{ minWidth: 150 }}>
          <div className="label">To</div>
          <input
            className="input"
            type="date"
            value={state.filters.dateTo}
            onChange={(e) => setFilters({ ...state.filters, dateTo: e.target.value })}
          />
        </div>

        <div className="field" style={{ minWidth: 170 }}>
          <div className="label">Type</div>
          <select
            className="select"
            value={state.filters.type}
            onChange={(e) => setFilters({ ...state.filters, type: e.target.value as 'all' | TransactionType })}
          >
            <option value="all">All</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>

        <div className="field" style={{ minWidth: 210 }}>
          <div className="label">Category</div>
          <select
            className="select"
            value={state.filters.category}
            onChange={(e) => setFilters({ ...state.filters, category: e.target.value as 'all' | string })}
          >
            <option value="all">All</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ minWidth: 160 }}>
          <div className="label">Group by</div>
          <select
            className="select"
            value={state.filters.groupBy}
            onChange={(e) =>
              setFilters({ ...state.filters, groupBy: e.target.value as typeof state.filters.groupBy })
            }
          >
            <option value="none">None</option>
            <option value="month">Month</option>
            <option value="category">Category</option>
          </select>
        </div>

        <div className="field" style={{ minWidth: 170 }}>
          <div className="label">Sort By</div>
          <select
            className="select"
            value={state.filters.sortField}
            onChange={(e) => setFilters({ ...state.filters, sortField: e.target.value as typeof state.filters.sortField })}
          >
            <option value="date">Date</option>
            <option value="amount">Amount</option>
            <option value="category">Category</option>
          </select>
        </div>

        <div className="field" style={{ minWidth: 130 }}>
          <div className="label">Direction</div>
          <select
            className="select"
            value={state.filters.sortDirection}
            onChange={(e) =>
              setFilters({ ...state.filters, sortDirection: e.target.value as typeof state.filters.sortDirection })
            }
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>

        <div className="btnRow" style={{ minWidth: 280, flexWrap: 'wrap' }}>
          <button className="btn" onClick={clearFilters}>
            Clear
          </button>
          <button className="btn" type="button" onClick={exportFilteredCsv} title="Export filtered rows as CSV">
            CSV
          </button>
          <button className="btn" type="button" onClick={exportFilteredJson} title="Export filtered rows as JSON">
            JSON
          </button>
          <button className="btn" type="button" onClick={exportAllCsv} title="Export entire dataset (ignores filters)">
            CSV (all)
          </button>
          {canEdit ? (
            <button className="btn btnPrimary" onClick={openAdd}>
              Add Transaction
            </button>
          ) : (
            <button className="btn" disabled title="Viewer is read-only">
              Add Transaction
            </button>
          )}
        </div>
      </div>

      {allTransactions.length === 0 ? (
        <div className="hintCard">
          <div className="sectionTitle" style={{ marginBottom: 8 }}>
            No transactions
          </div>
          <div className="muted">Hit Sync data in the header, or switch to Admin and add a few entries.</div>
        </div>
      ) : visibleTransactions.length === 0 ? (
        <div className="hintCard">
          <div className="sectionTitle" style={{ marginBottom: 8 }}>
            No results
          </div>
          <div className="muted">Nothing matches—loosen the date range, pick “All” for type, or clear search.</div>
        </div>
      ) : (
        <div className="tableWrap" aria-label="Transactions list">
          <div className="muted" style={{ marginBottom: 10 }}>
            Showing {visibleTransactions.length} transaction(s)
            {state.filters.groupBy !== 'none' ? ` · grouped by ${state.filters.groupBy}` : ''}
          </div>
          <table className="table">
            <thead>
              <tr>
                <th className="th">Date</th>
                <th className="th">Type</th>
                <th className="th">Amount</th>
                <th className="th">Category</th>
                <th className="th">Memo</th>
                {canEdit ? <th className="th">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {grouped
                ? grouped.flatMap((g, gi) => [
                    <tr key={`g-${g.key}`} className="tableGroupRow">
                      <td className="td" colSpan={canEdit ? 6 : 5}>
                        {g.label}{' '}
                        <span className="muted" style={{ fontWeight: 600 }}>
                          ({g.rows.length})
                        </span>
                      </td>
                    </tr>,
                    ...g.rows.map((tx, idx) => renderRow(tx, gi * 4 + idx)),
                  ])
                : visibleTransactions.map((tx, idx) => renderRow(tx, idx))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen ? (
        <TransactionModal
          key={`${modalMode}-${editingTx?.id ?? 'new'}`}
          mode={modalMode}
          initial={editingTx}
          onClose={() => setModalOpen(false)}
          onSave={(tx) => {
            const wasEdit = Boolean(editingTx)
            upsertTransaction(tx)
            pushToast(wasEdit ? 'Saved your edits.' : 'New line item added.', 'success')
          }}
        />
      ) : null}
    </div>
  )
}
