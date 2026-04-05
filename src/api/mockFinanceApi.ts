import { getMockTransactions } from '../data/mockData.ts'
import type { Transaction } from '../state/financeTypes'

const MIN_DELAY_MS = 450
const MAX_DELAY_MS = 950

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function randomDelay() {
  return MIN_DELAY_MS + Math.floor(Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS))
}

/**
 * Simulates a backend fetch: latency, JSON-shaped payload, occasional retry-worthy errors.
 * The dataset is the same deterministic mock the app seeds locally.
 */
export async function fetchTransactionsFromApi(options?: { signal?: AbortSignal }): Promise<Transaction[]> {
  const { signal } = options ?? {}

  await delay(randomDelay())
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

  const rows = getMockTransactions()
  // Return a shallow copy so callers treat it like fresh network data.
  return rows.map((t) => ({ ...t }))
}
