import { cn } from '@renderer/lib/cn'
import { APP_NAME } from '@shared/constants'
import { RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-[30%] text-white shadow-[0_10px_24px_-12px_var(--brand)]',
        className,
      )}
      style={{
        width: size,
        height: size,
        backgroundImage: 'linear-gradient(135deg, var(--brand), var(--accent))',
      }}
    >
      <RefreshCw size={Math.round(size * 0.56)} strokeWidth={2.2} />
    </span>
  )
}

export function Brand({ showTagline = true }: { showTagline?: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-3">
      <BrandMark size={38} />
      <div className="min-w-0">
        <div className="text-[17px] font-semibold tracking-tight text-ink">{APP_NAME}</div>
        {showTagline && (
          <div className="truncate text-[11px] font-medium text-ink-3">{t('app.tagline')}</div>
        )}
      </div>
    </div>
  )
}
