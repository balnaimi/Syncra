import { PageHeader } from '@renderer/components/layout/PageHeader'
import { SummaryChips } from '@renderer/components/transfer/SummaryChips'
import { TransferFields } from '@renderer/components/transfer/TransferFields'
import { Badge, type BadgeTone } from '@renderer/components/ui/Badge'
import { Button } from '@renderer/components/ui/Button'
import { ProgressBar } from '@renderer/components/ui/ProgressBar'
import { ModeIcon, StatusBadge, StatusDot } from '@renderer/components/ui/StatusBadge'
import { cn } from '@renderer/lib/cn'
import { basenameForPath, formatBytes, formatRelativeTime, formatSpeed } from '@renderer/lib/format'
import { getRequestIssue, isRequestComplete } from '@renderer/lib/transfer'
import { useAppStore } from '@renderer/stores/app'
import { useDraftStore } from '@renderer/stores/draft'
import { useHistoryStore } from '@renderer/stores/history'
import { sortJobs, useJobsStore } from '@renderer/stores/jobs'
import { useLauncherStore } from '@renderer/stores/launcher'
import { useSchedulesStore } from '@renderer/stores/schedules'
import { useUiStore } from '@renderer/stores/ui'
import { isDestructiveMode } from '@shared/transfers'
import { isTerminalJobStatus } from '@shared/types'
import {
  Activity,
  AlertTriangle,
  BookmarkPlus,
  CalendarClock,
  ChevronRight,
  Clock3,
  History,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PresetSaveDialog } from './PresetSaveDialog'
import { ScheduleEditorDialog } from './ScheduleEditorDialog'

export function TransferView() {
  const { t, i18n } = useTranslation()
  const appInfo = useAppStore((state) => state.appInfo)
  const refreshEngine = useAppStore((state) => state.refreshEngine)
  const request = useDraftStore((state) => state.request)
  const revision = useDraftStore((state) => state.revision)
  const setRequest = useDraftStore((state) => state.setRequest)
  const resetDraft = useDraftStore((state) => state.reset)
  const jobs = useJobsStore((state) => state.jobs)
  const historyEntries = useHistoryStore((state) => state.entries)
  const schedules = useSchedulesStore((state) => state.schedules)
  const setView = useUiStore((state) => state.setView)
  const launch = useLauncherStore((state) => state.launch)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [presetOpen, setPresetOpen] = useState(false)

  const handleStart = useCallback(() => {
    if (!appInfo) return
    const complete = isRequestComplete(request)
    const issue = complete ? getRequestIssue(request, appInfo) : null
    const engineReady = appInfo.engine.available && appInfo.engine.supported
    if (!complete || issue || !engineReady) return
    launch({ request, label: null })
  }, [appInfo, launch, request])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!(event.metaKey || event.ctrlKey) || event.key !== 'Enter') return
      if (document.querySelector('[role="dialog"]')) return
      event.preventDefault()
      handleStart()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleStart])

  if (!appInfo) return null

  const engine = appInfo.engine
  const engineProblem = !engine.available ? 'missing' : !engine.supported ? 'old' : null
  const engineReady = engine.available && engine.supported
  const complete = isRequestComplete(request)
  const issue = complete ? getRequestIssue(request, appInfo) : null
  const canStart = complete && !issue && engineReady
  const canConfigure = complete && !issue
  const activeJobs = sortJobs(jobs).filter((job) => !isTerminalJobStatus(job.status))
  const queuedCount = activeJobs.filter((job) => job.status === 'queued').length
  const liveJob = activeJobs[0]
  const nextSchedule = schedules
    .filter((schedule) => schedule.enabled && schedule.nextRunAt !== null)
    .sort((a, b) => (a.nextRunAt ?? 0) - (b.nextRunAt ?? 0))[0]
  const recent = historyEntries.slice(0, 3)

  const summaryTone: BadgeTone = !engineReady
    ? 'danger'
    : !complete
      ? 'neutral'
      : issue
        ? 'danger'
        : 'success'
  const summaryLabel = !engineReady
    ? t('transfer.summary.engineUnavailable')
    : !complete
      ? t('transfer.summary.incomplete')
      : issue
        ? t(`errors.${issue.code}`)
        : t('transfer.summary.ready')

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow={t('transfer.eyebrow')}
        title={t('transfer.title')}
        subtitle={t('transfer.subtitle')}
      />

      {engineProblem && (
        <div
          className={cn(
            'mb-6 flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between',
            engineProblem === 'missing'
              ? 'border-danger/25 bg-danger/10'
              : 'border-warning/25 bg-warning/10',
          )}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={cn(
                'mt-0.5 size-5 shrink-0',
                engineProblem === 'missing' ? 'text-danger' : 'text-warning',
              )}
            />
            <div>
              <p className="text-sm font-semibold text-ink">
                {engineProblem === 'missing'
                  ? t('transfer.engine.missingTitle')
                  : t('transfer.engine.oldTitle')}
              </p>
              <p className="mt-1 text-xs leading-5 text-ink-2">
                {engineProblem === 'missing'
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
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <TransferFields key={revision} value={request} onChange={setRequest} />

          {issue && (
            <div className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger/10 p-4 text-sm text-danger">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="leading-6">{t(`errors.${issue.code}`)}</p>
            </div>
          )}

          <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="lg"
                icon={<Play className="size-4" />}
                disabled={!canStart}
                onClick={handleStart}
              >
                {t('transfer.start')}
              </Button>
              <Button
                variant="secondary"
                icon={<CalendarClock className="size-4" />}
                disabled={!canConfigure}
                onClick={() => setScheduleOpen(true)}
              >
                {t('transfer.schedule')}
              </Button>
              <Button
                variant="ghost"
                icon={<BookmarkPlus className="size-4" />}
                disabled={!canConfigure}
                onClick={() => setPresetOpen(true)}
              >
                {t('transfer.savePreset')}
              </Button>
            </div>
            <Button variant="ghost" icon={<RotateCcw className="size-4" />} onClick={resetDraft}>
              {t('transfer.reset')}
            </Button>
          </div>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <section className="panel p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold tracking-tight text-ink">
                {t('transfer.summary.title')}
              </h2>
              <Badge tone={summaryTone} dot className="text-start">
                {summaryLabel}
              </Badge>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl border border-line bg-surface-2/60 p-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                  {t('transfer.source')}
                </p>
                <p
                  dir="ltr"
                  className="mt-0.5 truncate font-mono text-[11px] text-ink-2"
                  title={request.source}
                >
                  {request.source || '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                  {t('transfer.destination')}
                </p>
                <p
                  dir="ltr"
                  className="mt-0.5 truncate font-mono text-[11px] text-ink-2"
                  title={request.destination}
                >
                  {request.destination || '—'}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <SummaryChips request={request} />
            </div>

            {isDestructiveMode(request.options.mode) && (
              <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-warning">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {t('transfer.summary.destructive')}
              </p>
            )}
          </section>

          <section className="panel p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold tracking-tight text-ink">
                {t('transfer.live.title')}
              </h2>
              {activeJobs.length > 0 && (
                <Badge tone="brand" dot>
                  {t('topbar.activeTransfers', { count: activeJobs.length })}
                </Badge>
              )}
            </div>

            {liveJob ? (
              <div className="mt-4">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-ink-2">
                    <ModeIcon mode={liveJob.request.options.mode} size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p dir="auto" className="min-w-0 truncate text-sm font-medium text-ink">
                        {liveJob.label ??
                          `${basenameForPath(liveJob.request.source)} → ${basenameForPath(liveJob.request.destination)}`}
                      </p>
                      <StatusBadge status={liveJob.status} />
                    </div>
                    <p
                      dir="ltr"
                      className="mt-1 truncate font-mono text-[11px] text-ink-3"
                      title={liveJob.request.destination}
                    >
                      {liveJob.request.destination}
                    </p>
                    <ProgressBar
                      className="mt-3"
                      percent={liveJob.progress.percent}
                      indeterminate={
                        liveJob.status === 'running' &&
                        (liveJob.progress.percent === null || liveJob.progress.percent === 0)
                      }
                    />
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-ink-3">
                      <span>
                        <bdi dir="ltr">{formatSpeed(liveJob.progress.speedBytesPerSec)}</bdi>
                      </span>
                      <span>
                        <bdi dir="ltr">
                          {liveJob.progress.percent !== null
                            ? `${Math.round(liveJob.progress.percent)}%`
                            : '—'}
                        </bdi>
                      </span>
                    </div>
                    {liveJob.progress.currentFile && (
                      <p
                        dir="ltr"
                        className="mt-1 truncate font-mono text-[10px] text-ink-3"
                        title={liveJob.progress.currentFile}
                      >
                        {liveJob.progress.currentFile}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ms-2 mt-2"
                  onClick={() => setView('activity')}
                >
                  {t('transfer.live.viewAll')}
                  <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                </Button>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-line p-4 text-center">
                <Activity className="mx-auto size-5 text-ink-3" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-ink">{t('transfer.live.empty')}</p>
                <p className="mt-1 text-xs leading-5 text-ink-3">{t('transfer.live.emptyHint')}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2"
                  onClick={() => setView('activity')}
                >
                  {t('transfer.live.viewAll')}
                  <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                </Button>
              </div>
            )}

            {nextSchedule && nextSchedule.nextRunAt !== null && (
              <div className="mt-4 flex items-start gap-2 rounded-2xl border border-line bg-surface-2/60 p-3">
                <Clock3 className="mt-0.5 size-4 shrink-0 text-ink-3" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-ink-3">
                    {t('transfer.live.nextSchedule')}
                  </p>
                  <p className="truncate text-xs font-medium text-ink">{nextSchedule.label}</p>
                  <p className="text-[11px] text-ink-3">
                    {formatRelativeTime(nextSchedule.nextRunAt, i18n.language)}
                  </p>
                </div>
              </div>
            )}

            {queuedCount > 0 && (
              <p className="mt-3 text-xs text-ink-3">
                {t('transfer.live.queued', { count: queuedCount })}
              </p>
            )}
          </section>

          <section className="panel p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold tracking-tight text-ink">
                {t('transfer.recent.title')}
              </h2>
              {recent.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="-me-2"
                  onClick={() => setView('history')}
                >
                  {t('transfer.recent.viewAll')}
                </Button>
              )}
            </div>

            {recent.length === 0 ? (
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-line p-4">
                <History className="size-5 shrink-0 text-ink-3" aria-hidden="true" />
                <p className="text-xs text-ink-3">{t('transfer.recent.empty')}</p>
              </div>
            ) : (
              <div className="mt-3 space-y-1">
                {recent.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setView('history')}
                    className="flex w-full items-start gap-3 rounded-xl px-2 py-2 text-start transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                  >
                    <StatusDot status={entry.status} />
                    <div className="min-w-0 flex-1">
                      <p dir="auto" className="truncate text-xs font-medium text-ink">
                        {entry.label ??
                          `${basenameForPath(entry.source)} → ${basenameForPath(entry.destination)}`}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-3">
                        {formatRelativeTime(entry.finishedAt, i18n.language)}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-ink-3">
                      <bdi dir="ltr">{formatBytes(entry.bytesTransferred)}</bdi>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>

      {scheduleOpen && (
        <ScheduleEditorDialog
          open
          onOpenChange={setScheduleOpen}
          initialRequest={request}
          schedule={null}
        />
      )}
      {presetOpen && <PresetSaveDialog open onOpenChange={setPresetOpen} request={request} />}
    </div>
  )
}
