import FinanceProvider from './state/FinanceProvider'
import ThemeProvider from './theme/ThemeProvider'
import ToastProvider from './toast/ToastProvider'
import Dashboard from './components/Dashboard.tsx'
import './App.css'

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <FinanceProvider>
          <Dashboard />
        </FinanceProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
