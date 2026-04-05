import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext, readStoredThemePreference, writeStoredThemePreference, type ThemePreference } from './themeContext'

function applyDocumentTheme(resolved: 'light' | 'dark') {
  document.documentElement.dataset.theme = resolved
  document.documentElement.style.colorScheme = resolved
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => readStoredThemePreference() ?? 'system')
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false,
  )

  const resolved = useMemo(() => {
    if (preference === 'light' || preference === 'dark') return preference
    return systemDark ? 'dark' : 'light'
  }, [preference, systemDark])

  useEffect(() => {
    applyDocumentTheme(resolved)
  }, [resolved])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemDark(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const setPreference = useCallback((p: ThemePreference) => {
    setPreferenceState(p)
    writeStoredThemePreference(p)
  }, [])

  const cyclePreference = useCallback(() => {
    const order: ThemePreference[] = ['system', 'light', 'dark']
    const i = order.indexOf(preference)
    const next = order[(i + 1) % order.length]
    setPreference(next)
  }, [preference, setPreference])

  const value = useMemo(
    () => ({ preference, resolved, setPreference, cyclePreference }),
    [preference, resolved, setPreference, cyclePreference],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
