import { Button } from '@renderer/components/ui/Button'
import { Dialog } from '@renderer/components/ui/Dialog'
import { useLauncherStore } from '@renderer/stores/launcher'
import { AlertTriangle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function TransferConfirmDialog() {
  const { t } = useTranslation()
  const pending = useLauncherStore((state) => state.pending)
  const confirm = useLauncherStore((state) => state.confirm)
  const cancel = useLauncherStore((state) => state.cancel)

  if (!pending) return null

  const { request } = pending
  const mode = request.options.mode
  const isMirror = mode === 'mirror'
  const title = isMirror ? t('confirm.mirror.title') : t('confirm.move.title')
  const description = isMirror
    ? t('confirm.mirror.body', {
        source: request.source,
        destination: request.destination,
      })
    : t('confirm.move.body', { source: request.source })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) cancel()
      }}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={cancel}>
            {t('confirm.cancel')}
          </Button>
          <Button variant="danger" onClick={confirm}>
            {t('confirm.confirm')}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3 rounded-2xl border border-warning/25 bg-warning/10 p-4">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
        <div className="min-w-0 text-xs leading-5 text-ink-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
            {t('transfer.source')}
          </p>
          <p dir="ltr" className="mt-0.5 break-all font-mono text-[11px] text-ink-2">
            {request.source}
          </p>
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-ink-3">
            {t('transfer.destination')}
          </p>
          <p dir="ltr" className="mt-0.5 break-all font-mono text-[11px] text-ink-2">
            {request.destination}
          </p>
        </div>
      </div>
    </Dialog>
  )
}
