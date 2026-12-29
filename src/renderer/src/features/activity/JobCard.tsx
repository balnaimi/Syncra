import { SummaryChips } from '@renderer/components/transfer/SummaryChips'
import { Badge } from '@renderer/components/ui/Badge'
import { Button } from '@renderer/components/ui/Button'
import { ConfirmDialog } from '@renderer/components/ui/ConfirmDialog'
import { ProgressBar } from '@renderer/components/ui/ProgressBar'
import { ModeIcon, StatusBadge } from '@renderer/components/ui/StatusBadge'
import { cn } from '@renderer/lib/cn'
import {
  basenameForPath,
  formatBytes,
  formatDuration,
  formatEta,
  formatSpeed,
} from '@renderer/lib/format'
import { useAppStore } from '@renderer/stores/app'
import { useJobsStore } from '@renderer/stores/jobs'
import { isTerminalJobStatus, type JobSnapshot } from '@shared/types'
import {
  AlertCircle,
  ChevronDown,
  ListX,
  LoaderCircle,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface-2/60 px-3 py-2">
      <p className="text-[10px] font-medium text-ink-3">{label}</p>
      <p className="mt-0.5 truncate text-xs font-medium text-ink-2">
        <bdi dir="ltr">{value}</bdi>
      </p>
    </div>
  )
}

export function JobCard({ job }: { job: JobSnapshot }) {
  const { t, i18n } = useTranslation()
  const pauseSupported = useAppStore((state) => state.appInfo?.pauseSupported ?? false)
  const pause = useJobsStore((state) => state.pause)
  const resume = useJobsStore((state) => state.resume)
  const cancel = useJobsStore((state) => state.cancel)
  const retry = useJobsStore((state) => state.retry)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)

  const terminal = isTerminalJobStatus(job.status)
  const title =
    job.label ??
    `${basenameForPath(job.request.source)} → ${basenameForPath(job.request.destination)}`
  const errorMessage = job.error
    ? i18n.exists(`errors.${job.error.code}`)
      ? t(`errors.${job.error.code}`)
      : job.error.code
    : null

  const actions = []
  if (job.status === 'queued') {
    actions.push(
      <Button
        key="remove"
        variant="secondary"
        size="sm"
        icon={<ListX className="size-3.5" />}
        onClick={() => void cancel(job.id)}
      >
        {t('activity.removeFromQueue')}
      </Button>,
    )
  } else if (job.status === 'running' || job.status === 'paused' || job.status === 'verifying') {
    if (job.status === 'running' && pauseSupported) {
      actions.push(
        <Button
          key="pause"
          variant="secondary"
          size="sm"
          icon={<Pause className="size-3.5" />}
          onClick={() => void pause(job.id)}
        >
          {t('activity.pause')}
        </Button>,
      )
    }
    if (job.status === 'paused') {
      actions.push(
        <Button
          key="resume"
          variant="secondary"
          size="sm"
          icon={<Play className="size-3.5" />}
          onClick={() => void resume(job.id)}
        >
          {t('activity.resume')}
        </Button>,
      )
    }
    actions.push(
      <Button
        key="cancel"
        variant="danger"
        size="sm"
        icon={<Square className="size-3.5" />}
        onClick={() => setCancelOpen(true)}
      >
        {t('activity.cancel')}
      </Button>,
    )
  } else if (job.status === 'failed' || job.status === 'canceled') {
    actions.push(
      <Button
        key="retry"
        variant="secondary"
        size="sm"
        icon={<RotateCcw className="size-3.5" />}
        onClick={() => void retry(job.id)}
      >
        {t('common.retry')}
      </Button>,
    )
  } else if (job.status === 'completed') {
    actions.push(
      <Button
        key="again"
        variant="secondary"
        size="sm"
        icon={<RefreshCw className="size-3.5" />}
        onClick={() => void retry(job.id)}
      >
        {t('activity.runAgain')}
      </Button>,
    )
  }

  return (
    <article className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface-2 text-ink-2">
            <ModeIcon mode={job.request.options.mode} size={17} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                dir="auto"
                className="min-w-0 truncate text-sm font-semibold tracking-tight text-ink"
              >
                {title}
              </h3>
              {job.scheduled && <Badge tone="brand">{t('chips.scheduled')}</Badge>}
              {job.request.options.dryRun && <Badge tone="warning">{t('chips.preview')}</Badge>}
            </div>
            <p
              dir="ltr"
              className="mt-1 truncate font-mono text-[11px] text-ink-3"
              title={`${job.request.source} → ${job.request.destination}`}
            >
              {job.request.source} → {job.request.destination}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={job.status} />
          {actions}
        </div>
      </div>

      {job.status === 'queued' ? (
        <p className="mt-4 text-xs text-ink-3">
          {t('activity.queuePosition', { position: job.queuePosition ?? 0 })}
        </p>
      ) : !terminal ? (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs text-ink-3">
              {job.status === 'verifying' && (
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
              )}
              {job.status === 'verifying' ? t('progress.verifying') : t('progress.currentFile')}
            </span>
            <span className="text-xs font-medium text-ink-2">
              <bdi dir="ltr">
                {job.progress.percent !== null ? `${Math.round(job.progress.percent)}%` : '—'}
              </bdi>
            </span>
          </div>
          <ProgressBar
            className="mt-2"
            percent={job.progress.percent}
            indeterminate={
              job.status === 'running' &&
              (job.progress.percent === null || job.progress.percent === 0)
            }
          />
          {job.status !== 'verifying' && job.progress.currentFile && (
            <p
              dir="ltr"
              className="mt-2 truncate font-mono text-[11px] text-ink-3"
              title={job.progress.currentFile}
            >
              {job.progress.currentFile}
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label={t('progress.speed')} value={formatSpeed(job.progress.speedBytesPerSec)} />
            <Stat label={t('progress.remaining')} value={formatEta(job.progress.etaSeconds)} />
            <Stat label={t('progress.files')} value={String(job.progress.filesTransferred)} />
            <Stat label={t('progress.size')} value={formatBytes(job.progress.bytesTransferred)} />
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat
              label={t('progress.files')}
              value={String(job.result?.filesTransferred ?? job.progress.filesTransferred)}
            />
            <Stat
              label={t('progress.size')}
              value={formatBytes(job.result?.bytesTransferred ?? job.progress.bytesTransferred)}
            />
            <Stat
              label={t('progress.duration')}
              value={formatDuration(job.result?.durationMs ?? 0)}
            />
          </div>

          {job.status === 'completed' && job.request.options.dryRun && (
            <p className="mt-3 text-xs leading-5 text-ink-3">{t('activity.dryRunFinished')}</p>
          )}

          {job.status === 'failed' && job.error && (
            <div className="mt-4 rounded-2xl border border-danger/25 bg-danger/10 p-4">
              <div className="flex items-start gap-2 text-sm text-danger">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-medium">{errorMessage}</p>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-medium text-danger">
                      {t('activity.errorDetails')}
                    </summary>
                    <pre
                      dir="ltr"
                      className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface-2 p-3 font-mono text-[11px] leading-5 text-ink-2"
                    >
                      {job.error.detail || t('activity.unknownError')}
                    </pre>
                  </details>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={detailsOpen}
          onClick={() => setDetailsOpen((open) => !open)}
          className="inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-ink-3 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          {detailsOpen ? t('activity.hideDetails') : t('activity.details')}
          <ChevronDown
            className={cn('size-3.5 transition-transform', detailsOpen && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
      </div>

      {detailsOpen && (
        <div className="mt-3 rounded-2xl border border-line bg-surface-2/60 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                {t('transfer.source')}
              </p>
              <p dir="ltr" className="mt-1 break-all font-mono text-[11px] text-ink-2">
                {job.request.source}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                {t('transfer.destination')}
              </p>
              <p dir="ltr" className="mt-1 break-all font-mono text-[11px] text-ink-2">
                {job.request.destination}
              </p>
            </div>
          </div>
          <div className="mt-3">
            <SummaryChips request={job.request} />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={t('activity.cancelTitle')}
        description={t('activity.cancelBody')}
        confirmLabel={t('activity.cancelConfirm')}
        variant="danger"
        onConfirm={() => cancel(job.id)}
      />
    </article>
  )
}
