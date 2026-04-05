import { useTheme } from '../theme/themeContext'

function labelFor(p: 'light' | 'dark' | 'system') {
  if (p === 'light') return 'Light'
  if (p === 'dark') return 'Dark'
  return 'System'
}

export default function ThemeToggle() {
  const { preference, resolved, cyclePreference } = useTheme()

  return (
    <div className="field" style={{ minWidth: 160 }}>
      <div className="label">Appearance</div>
      <button
        type="button"
        className="btn themeCycleBtn"
        onClick={cyclePreference}
        title="Cycle: system → light → dark"
        aria-label={`Theme: ${labelFor(preference)}. Click to change.`}
      >
        <span className="themeCycleLabel">{labelFor(preference)}</span>
        <span className="themeCycleHint">{preference === 'system' ? `(${resolved})` : ''}</span>
      </button>
    </div>
  )
}
