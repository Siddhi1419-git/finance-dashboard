import { createContext, useContext } from 'react'

export type ToastTone = 'neutral' | 'success' | 'notice'

export type ToastContextValue = {
  pushToast: (message: string, tone?: ToastTone) => void
}

export const ToastContext = createContext<ToastContextValue | undefined>(undefined)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
