import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastTone } from './toastContext'

type Entry = { id: number; message: string; tone: ToastTone }

let nextId = 0

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Entry | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  const pushToast = useCallback((message: string, tone: ToastTone = 'neutral') => {
    clearTimeout(timerRef.current)
    const id = ++nextId
    setToast({ id, message, tone })
    timerRef.current = setTimeout(() => {
      setToast((t) => (t?.id === id ? null : t))
    }, 4200)
  }, [])

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const dismiss = useCallback(() => {
    clearTimeout(timerRef.current)
    setToast(null)
  }, [])

  const value = useMemo(() => ({ pushToast }), [pushToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <div className={`toast toast--${toast.tone}`} role="status" aria-live="polite" aria-atomic="true">
          <span className="toastText">{toast.message}</span>
          <button type="button" className="toastDismiss btn" onClick={dismiss} aria-label="Dismiss">
            ×
          </button>
        </div>
      ) : null}
    </ToastContext.Provider>
  )
}
