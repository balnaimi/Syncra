import { cn } from '../lib/cn'
import { APP_NAME } from '../lib/constants'
import { useSiteI18n } from '../lib/i18n'

export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}icon-192.png`}
      alt=""
      aria-hidden="true"
      width={40}
      height={40}
      className={cn(
        'size-10 shrink-0 rounded-[30%] drop-shadow-[0_14px_30px_rgba(109,93,252,0.45)]',
        className,
      )}
    />
  )
}

export function Brand({ compact = false }: { compact?: boolean }) {
  const { t } = useSiteI18n()
  return (
    <span className="flex items-center gap-3">
      <BrandMark className="size-9 sm:size-10" />
      <span className="flex min-w-0 flex-col">
        <span className="text-[17px] font-semibold leading-5 tracking-[-0.02em] text-ink">
          {APP_NAME}
        </span>
        {!compact && (
          <span className="truncate text-[11px] font-medium text-ink-3">{t('footer.tagline')}</span>
        )}
      </span>
    </span>
  )
}
