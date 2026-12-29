import { Badge } from '@renderer/components/ui/Badge'
import { ModeBadge } from '@renderer/components/ui/StatusBadge'
import { hasRemoteEndpoint } from '@shared/transfers'
import type { TransferRequest } from '@shared/types'
import { useTranslation } from 'react-i18next'

export function SummaryChips({ request }: { request: TransferRequest }) {
  const { t } = useTranslation()
  const { options } = request
  const remote = hasRemoteEndpoint(request)

  return (
    <div className="flex flex-wrap gap-1.5">
      <ModeBadge mode={options.mode} />
      <Badge tone="neutral">{t(`transfer.conflicts.${options.conflict}`)}</Badge>
      {options.checksum && <Badge tone="neutral">{t('chips.checksum')}</Badge>}
      {options.verifyAfter && <Badge tone="success">{t('chips.verify')}</Badge>}
      {options.dryRun && <Badge tone="warning">{t('chips.preview')}</Badge>}
      {options.followSymlinks && <Badge tone="neutral">{t('chips.symlinks')}</Badge>}
      {options.compress && <Badge tone="neutral">{t('chips.compress')}</Badge>}
      {remote && <Badge tone="info">{t('chips.remote')}</Badge>}
      {options.bandwidthLimitKbps !== null && (
        <Badge tone="neutral">{t('chips.limit', { value: options.bandwidthLimitKbps })}</Badge>
      )}
      {options.excludePatterns.length > 0 && (
        <Badge tone="neutral">
          {t('chips.excludes', { count: options.excludePatterns.length })}
        </Badge>
      )}
    </div>
  )
}
