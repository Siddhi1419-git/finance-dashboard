import { useMemo } from 'react'
import { useFinance } from '../state/financeContext'
import type { FinanceRole } from '../state/financeTypes'

function roleLabel(role: FinanceRole) {
  return role === 'admin' ? 'Admin' : 'Viewer'
}

export default function RoleSwitcher() {
  const { state, setRole, canEdit } = useFinance()

  const viewerNote = useMemo(
    () =>
      canEdit
        ? 'Admin: you can add rows, tweak amounts, or reset the demo data.'
        : 'Viewer is read-only—flip to Admin if you need to change anything.',
    [canEdit],
  )

  return (
    <div className="field" style={{ minWidth: 210 }}>
      <div className="label">Role</div>
      <select
        className="select"
        value={state.role}
        onChange={(e) => setRole(e.target.value as FinanceRole)}
        aria-label="Role switcher"
      >
        <option value="viewer">{roleLabel('viewer')}</option>
        <option value="admin">{roleLabel('admin')}</option>
      </select>
      <div className="muted" style={{ marginTop: 6 }}>
        {viewerNote}
      </div>
    </div>
  )
}

