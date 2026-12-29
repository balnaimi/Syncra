import { Button } from '@renderer/components/ui/Button'
import { cn } from '@renderer/lib/cn'
import { useAppStore } from '@renderer/stores/app'
import type { EngineInfo } from '@shared/types'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function EngineAlert({ engine }: { engine: EngineInfo }) {
  const { t } = useTranslation()
  const refreshEngine = useAppStore((state) => state.refreshEngine)

  if (engine.available && engine.supported) return null

  const missing = !engine.available

  return (
    <div
      className={cn(
        'mb-6 flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between',
        missing ? 'border-danger/25 bg-danger/10' : 'border-warning/25 bg-warning/10',
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className={cn('mt-0.5 size-5 shrink-0', missing ? 'text-danger' : 'text-warning')}
        />
        <div>
          <p className="text-sm font-semibold text-ink">
            {missing ? t('transfer.engine.missingTitle') : t('transfer.engine.oldTitle')}
          </p>
          <p className="mt-1 text-xs leading-5 text-ink-2">
            {missing
              ? t('transfer.engine.missingBody')
              : t('transfer.engine.oldBody', { version: engine.version ?? '—' })}
          </p>
        </div>
      </div>
      <Button
        variant="secondary"
        size="sm"
        icon={<RefreshCw className="size-3.5" />}
        onClick={() => void refreshEngine()}
      >
        {t('transfer.engine.refresh')}
      </Button>
    </div>
  )
}
