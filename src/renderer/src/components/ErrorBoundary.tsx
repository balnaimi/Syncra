import { Button } from '@renderer/components/ui/Button'
import { AlertTriangle } from 'lucide-react'
import { Component, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

function CrashScreen({ onReload }: { onReload: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="app-shell flex h-screen w-screen items-center justify-center bg-canvas p-6">
      <div className="panel w-full max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-danger/20 bg-danger/10 text-danger">
          <AlertTriangle className="size-5" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold tracking-tight text-ink">{t('error.title')}</h1>
        <p className="mt-2 text-sm leading-6 text-ink-2">{t('error.body')}</p>
        <Button variant="primary" className="mt-6" onClick={onReload}>
          {t('error.reload')}
        </Button>
      </div>
    </div>
  )
}

interface ErrorBoundaryState {
  hasError: boolean
}

export default class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('renderer error:', error, info)
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <CrashScreen
          onReload={() => {
            this.setState({ hasError: false })
            window.location.reload()
          }}
        />
      )
    }
    return this.props.children
  }
}
