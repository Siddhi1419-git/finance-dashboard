# Finance Dashboard

Interactive finance dashboard built with **React 19**, **TypeScript**, **Vite**, and **Chart.js**. It is intentionally frontend-only (no real backend), but behaves like a small product: mock API-style loading, persistence, RBAC, exports, and a theme system.

## What this demonstrates

- **Design / UX**: Card layout, clear hierarchy, empty states, modal forms, grouped tables, subtle motion (cards, rows, modal), lightweight toasts for exports/sync/saves, skip link + keyboard-friendly dialogs.
- **Responsiveness**: Summary and chart grids collapse to a single column on smaller widths; tables scroll horizontally when needed.
- **Functionality**: Overview metrics, trend + category charts, transaction CRUD (Admin), simulated Viewer read-only mode.
- **State management**: One `useReducer` + Context for finance state; separate light context for theme preference.
- **Technical structure**: Small modules (`api/`, `data/`, `state/`, `theme/`, `utils/`, `components/`) instead of a single oversized file.

## Features

### Dashboard

- Summary cards: total balance (with starting balance), income, expenses.
- **Balance trend** (line) and **spending breakdown** (pie), with colors that follow the active theme.

### Transactions

- Search, type + category filters, **date range** (inclusive), sort field + direction.
- **Group by** month or category (section headers in the table).
- **Export**: CSV / JSON for the **filtered** list, plus **CSV (all)** for the full dataset (ignores filters).
- Add / edit / delete when role is Admin.

### RBAC (simulated)

- **Viewer**: read-only (no mutating actions).
- **Admin**: add, edit, delete, reset dataset to the built-in mock generator.

### Optional enhancements (assignment extras)

| Enhancement | Implementation |
|-------------|----------------|
| Dark mode | **System / light / dark** toggle (stored in `localStorage`). Inline script in `index.html` reduces theme flash before React mounts. |
| Persistence | `localStorage` key `finance-dashboard:v1` stores role, transactions, filters, and last sync timestamp. |
| Mock API | `src/api/mockFinanceApi.ts` wraps `getMockTransactions()` with **random latency** and `AbortSignal` support. Initial load and **Sync data** use the same helper. |
| Motion | CSS transitions on controls/cards; modal + row enter animations; chart animation duration tuned for a calm feel. |
| Export | `src/utils/exportUtils.ts` — CSV with basic escaping, JSON pretty-print. |
| Advanced filters | Date range + table grouping by month or category. |

## Tech stack

- React (Vite) + TypeScript  
- Chart.js via `react-chartjs-2`  
- Plain CSS (variables on `:root` / `html[data-theme]`, no UI framework)

## Setup

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Project layout (high level)

- `src/state/` — reducer, context, types, persistence wiring.  
- `src/api/` — mock network layer.  
- `src/data/` — deterministic mock transaction generator (`getMockTransactions`).  
- `src/theme/` — theme preference + document `data-theme`.  
- `src/utils/` — formatting, sorting/filter helpers, chart palette readers, export helpers.  
- `src/components/` — dashboard sections and UI pieces.

## Notes for reviewers

- First-time visitors (no saved state) see a short **loading skeleton** while the mock request finishes; afterwards, data is read from `localStorage` unless you clear site data or use **Reset** / **Sync data**.
- **Sync data** replaces the in-memory list with a fresh mock API payload (useful to demo the async path). **Reset** restores the generator output immediately (Admin only).
- Currency formatting uses `Intl.NumberFormat` with USD; the starting balance constant lives in `src/utils/financeUtils.ts` (`INITIAL_BALANCE`).
