import { cn } from '@renderer/lib/cn'
import { type ToastVariant, useToastStore } from '@renderer/stores/toast'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const ICONS: Record<ToastVariant, typeof Info> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

const ICON_COLORS: Record<ToastVariant, string> = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-info',
}

export function Toaster() {
  const { t } = useTranslation()
  const toasts = useToastStore((state) => state.toasts)
  const remove = useToastStore((state) => state.remove)

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex flex-col items-end gap-2 p-4 sm:p-6">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.variant]
        return (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className="toast-enter pointer-events-auto flex w-[min(420px,calc(100vw-2rem))] items-start gap-3 rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-float)]"
          >
            <Icon
              className={cn('mt-0.5 size-5 shrink-0', ICON_COLORS[toast.variant])}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{toast.title}</p>
              {toast.description && (
                <p className="mt-1 whitespace-pre-line break-words text-xs leading-5 text-ink-2">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label={t('common.close')}
              className="rounded-lg p-1 text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
              onClick={() => remove(toast.id)}
            >
              <X className="size-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
