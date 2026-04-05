import type { Transaction } from '../state/financeTypes'

function downloadBlob(filename: string, mime: string, body: string) {
  const blob = new Blob([body], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function escapeCsvCell(value: string) {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

export function exportTransactionsCsv(transactions: Transaction[], filename = 'transactions.csv') {
  const headers = ['id', 'date', 'type', 'amount', 'category', 'memo']
  const lines = [
    headers.join(','),
    ...transactions.map((tx) =>
      [
        escapeCsvCell(tx.id),
        escapeCsvCell(tx.date),
        escapeCsvCell(tx.type),
        escapeCsvCell(String(tx.amount)),
        escapeCsvCell(tx.category),
        escapeCsvCell(tx.memo ?? ''),
      ].join(','),
    ),
  ]
  downloadBlob(filename, 'text/csv;charset=utf-8', lines.join('\n'))
}

export function exportTransactionsJson(transactions: Transaction[], filename = 'transactions.json') {
  const body = JSON.stringify(transactions, null, 2)
  downloadBlob(filename, 'application/json;charset=utf-8', body)
}
