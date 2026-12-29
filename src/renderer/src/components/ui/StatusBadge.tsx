import type { JobStatus, TransferMode } from '@shared/types'
import { ArrowRightLeft, Copy, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge, type BadgeTone } from './Badge'

const STATUS_TONES: Record<JobStatus, BadgeTone> = {
  queued: 'neutral',
  running: 'brand',
  paused: 'warning',
  verifying: 'info',
  canceling: 'warning',
  completed: 'success',
  failed: 'danger',
  canceled: 'neutral',
}

export function StatusBadge({ status }: { status: JobStatus }) {
  const { t } = useTranslation()
  return (
    <Badge tone={STATUS_TONES[status]} dot>
      {t(`status.${status}`)}
    </Badge>
  )
}

const DOT_COLORS: Record<JobStatus, string> = {
  queued: 'bg-ink-3',
  running: 'bg-brand',
  paused: 'bg-warning',
  verifying: 'bg-info',
  canceling: 'bg-warning',
  completed: 'bg-success',
  failed: 'bg-danger',
  canceled: 'bg-ink-3',
}

export function StatusDot({ status }: { status: JobStatus }) {
  return <span className={`mt-1.5 size-2 shrink-0 rounded-full ${DOT_COLORS[status]}`} />
}

export function ModeIcon({ mode, size = 14 }: { mode: TransferMode; size?: number }) {
  if (mode === 'mirror') return <RefreshCw size={size} aria-hidden="true" />
  if (mode === 'move') return <ArrowRightLeft size={size} aria-hidden="true" />
  return <Copy size={size} aria-hidden="true" />
}

export function ModeBadge({ mode }: { mode: TransferMode }) {
  const { t } = useTranslation()
  return (
    <Badge tone="neutral" icon={<ModeIcon mode={mode} size={12} />}>
      {t(`transfer.modes.${mode}`)}
    </Badge>
  )
}
