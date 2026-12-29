import { PageHeader } from '@renderer/components/layout/PageHeader'
import { SummaryChips } from '@renderer/components/transfer/SummaryChips'
import { Badge } from '@renderer/components/ui/Badge'
import { Button } from '@renderer/components/ui/Button'
import { ConfirmDialog } from '@renderer/components/ui/ConfirmDialog'
import { EmptyState } from '@renderer/components/ui/EmptyState'
import { Switch } from '@renderer/components/ui/Switch'
import { ScheduleEditorDialog } from '@renderer/features/transfer/ScheduleEditorDialog'
import { basenameForPath, formatDateTime, formatRelativeTime } from '@renderer/lib/format'
import { useDraftStore } from '@renderer/stores/draft'
import { useSchedulesStore } from '@renderer/stores/schedules'
import type { ScheduleView } from '@shared/types'
import { CalendarClock, Clock3, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

function ScheduleCard({ schedule }: { schedule: ScheduleView }) {
  const { t, i18n } = useTranslation()
  const remove = useSchedulesStore((state) => state.remove)
  const setEnabled = useSchedulesStore((state) => state.setEnabled)
  const runNow = useSchedulesStore((state) => state.runNow)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const title = schedule.label || t('scheduleDialog.defaultName')

  return (
    <article className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface-2 text-ink-2">
            <CalendarClock className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                dir="auto"
                className="min-w-0 truncate text-sm font-semibold tracking-tight text-ink"
              >
                {title}
              </h3>
              <Badge tone={schedule.enabled ? 'success' : 'neutral'} dot>
                {schedule.enabled ? t('schedules.enabled') : t('schedules.paused')}
              </Badge>
            </div>
            <p className="mt-1 text-xs leading-5 text-ink-3">
              {schedule.enabled && schedule.nextRunAt !== null
                ? `${t('schedules.nextRun')}: ${formatRelativeTime(schedule.nextRunAt, i18n.language)}`
                : t('schedules.noNextRun')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Switch
            checked={schedule.enabled}
            onCheckedChange={(checked) => void setEnabled(schedule.id, checked)}
            label={t('schedules.enabled')}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<Pencil className="size-3.5" />}
            onClick={() => setEditOpen(true)}
          >
            {t('schedules.edit')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Play className="size-3.5" />}
            onClick={() => void runNow(schedule.id)}
          >
            {t('schedules.runNow')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="size-3.5" />}
            onClick={() => setDeleteOpen(true)}
          >
            {t('schedules.delete')}
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl border border-line bg-surface-2/60 p-4 sm:grid-cols-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
            {t('schedules.cron')}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-xs text-ink-2">
            {schedule.cron}
          </p>
          {schedule.enabled && schedule.nextRunAt !== null && (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-3">
              <Clock3 className="size-3.5" aria-hidden="true" />
              {formatDateTime(schedule.nextRunAt, i18n.language)}
            </p>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
            {t('transfer.paths')}
          </p>
          <p
            dir="ltr"
            className="mt-1 truncate font-mono text-[11px] text-ink-2"
            title={schedule.request.source}
          >
            {basenameForPath(schedule.request.source)}
          </p>
          <p
            dir="ltr"
            className="mt-1 truncate font-mono text-[11px] text-ink-3"
            title={schedule.request.destination}
          >
            {schedule.request.destination}
          </p>
        </div>
        <div className="sm:col-span-2">
          <SummaryChips request={schedule.request} />
        </div>
      </div>

      {editOpen && (
        <ScheduleEditorDialog
          open
          onOpenChange={setEditOpen}
          initialRequest={schedule.request}
          schedule={schedule}
        />
      )}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('schedules.deleteTitle')}
        description={t('schedules.deleteBody')}
        confirmLabel={t('common.delete')}
        variant="danger"
        onConfirm={() => remove(schedule.id)}
      />
    </article>
  )
}

export function SchedulesView() {
  const { t } = useTranslation()
  const schedules = useSchedulesStore((state) => state.schedules)
  const draftRequest = useDraftStore((state) => state.request)
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <div className="page-enter">
      <PageHeader
        title={t('schedules.title')}
        subtitle={t('schedules.subtitle')}
        actions={
          <Button
            variant="primary"
            icon={<Plus className="size-4" />}
            onClick={() => setCreateOpen(true)}
          >
            {t('schedules.new')}
          </Button>
        }
      />

      {schedules.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="size-6" aria-hidden="true" />}
          title={t('schedules.emptyTitle')}
          description={t('schedules.emptyBody')}
          action={
            <Button
              variant="secondary"
              icon={<Plus className="size-4" />}
              onClick={() => setCreateOpen(true)}
            >
              {t('schedules.emptyAction')}
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {schedules.map((schedule) => (
            <ScheduleCard key={schedule.id} schedule={schedule} />
          ))}
        </div>
      )}

      {createOpen && (
        <ScheduleEditorDialog
          open
          onOpenChange={setCreateOpen}
          initialRequest={draftRequest}
          schedule={null}
        />
      )}
    </div>
  )
}
