import type { Transaction } from '../state/financeTypes'

const monthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function toISODate(d: Date) {
  // YYYY-MM-DD in local time
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function withDate(year: number, monthIndex: number, day: number) {
  return new Date(year, monthIndex, day)
}

/**
 * Deterministic "mock" dataset based on current date so the charts stay relevant.
 * Uses a fixed pattern across the last 6 months.
 */
export function getMockTransactions(): Transaction[] {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth() - 5, 1)

  const baseSalary = 5000

  const categories = {
    rent: 'Rent',
    groceries: 'Groceries',
    utilities: 'Utilities',
    transport: 'Transport',
    entertainment: 'Entertainment',
    dining: 'Dining',
    shopping: 'Shopping',
  }

  const txs: Transaction[] = []

  for (let i = 0; i < 6; i++) {
    const monthDate = new Date(start.getFullYear(), start.getMonth() + i, 1)
    const year = monthDate.getFullYear()
    const monthIndex = monthDate.getMonth()
    const mName = monthNames[monthIndex]

    const salary = baseSalary + 150 * i
    txs.push({
      id: `income-${mName}-${year}`,
      date: toISODate(withDate(year, monthIndex, 1)),
      amount: salary,
      category: 'Salary',
      type: 'income',
      memo: 'Monthly salary',
    })

    txs.push({
      id: `expense-rent-${mName}-${year}`,
      date: toISODate(withDate(year, monthIndex, 5)),
      amount: 1800,
      category: categories.rent,
      type: 'expense',
      memo: 'Home rent',
    })

    const groceries = 420 + 25 * i
    txs.push({
      id: `expense-groceries-${mName}-${year}`,
      date: toISODate(withDate(year, monthIndex, 12)),
      amount: groceries,
      category: categories.groceries,
      type: 'expense',
      memo: i % 2 === 0 ? 'Weekly groceries' : 'Monthly groceries',
    })

    const utilities = 160 + 10 * (i % 2)
    txs.push({
      id: `expense-utilities-${mName}-${year}`,
      date: toISODate(withDate(year, monthIndex, 20)),
      amount: utilities,
      category: categories.utilities,
      type: 'expense',
      memo: 'Electricity + internet',
    })

    const transport = 110 + 5 * i
    txs.push({
      id: `expense-transport-${mName}-${year}`,
      date: toISODate(withDate(year, monthIndex, 15)),
      amount: transport,
      category: categories.transport,
      type: 'expense',
      memo: 'Commute and rides',
    })

    const entertainment = 180 + 20 * (i % 3)
    txs.push({
      id: `expense-entertainment-${mName}-${year}`,
      date: toISODate(withDate(year, monthIndex, 25)),
      amount: entertainment,
      category: categories.entertainment,
      type: 'expense',
      memo: 'Movies, subscriptions, etc.',
    })

    // Add some "optional" categories to make the breakdown interesting.
    if (i % 2 === 0) {
      const shopping = 230 + 20 * i
      txs.push({
        id: `expense-shopping-${mName}-${year}`,
        date: toISODate(withDate(year, monthIndex, 7)),
        amount: shopping,
        category: categories.shopping,
        type: 'expense',
        memo: 'Shopping and household items',
      })
    }

    if (i % 3 === 0) {
      const dining = 120 + 15 * i
      txs.push({
        id: `expense-dining-${mName}-${year}`,
        date: toISODate(withDate(year, monthIndex, 18)),
        amount: dining,
        category: categories.dining,
        type: 'expense',
        memo: 'Eating out',
      })
    }

    // Add an occasional income adjustment.
    if (i === 2) {
      txs.push({
        id: `income-bonus-${mName}-${year}`,
        date: toISODate(withDate(year, monthIndex, 28)),
        amount: 450,
        category: 'Bonus',
        type: 'income',
        memo: 'Performance bonus',
      })
    }
  }

  return txs.sort((a, b) => a.date.localeCompare(b.date))
}

