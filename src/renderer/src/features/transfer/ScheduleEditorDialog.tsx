import { TransferFields } from '@renderer/components/transfer/TransferFields'
import { Button } from '@renderer/components/ui/Button'
import { Dialog } from '@renderer/components/ui/Dialog'
import { Switch } from '@renderer/components/ui/Switch'
import { messageForApiError } from '@renderer/lib/errors'
import { formatDateTime } from '@renderer/lib/format'
import { getRequestIssue, isRequestComplete } from '@renderer/lib/transfer'
import { useAppStore } from '@renderer/stores/app'
import { useSchedulesStore } from '@renderer/stores/schedules'
import { useToastStore } from '@renderer/stores/toast'
import { previewCron } from '@shared/cron'
import type { ScheduleInput, ScheduleView, TransferRequest } from '@shared/types'
import { Clock3 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

const CRON_PRESETS = [
  { key: 'hourly', value: '0 * * * *' },
  { key: 'daily', value: '0 2 * * *' },
  { key: 'weekly', value: '0 3 * * 0' },
  { key: 'monthly', value: '0 4 1 * *' },
] as const

function cloneRequest(request: TransferRequest): TransferRequest {
  return {
    ...request,
    options: {
      ...request.options,
      excludePatterns: [...request.options.excludePatterns],
    },
  }
}

interface ScheduleEditorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialRequest: TransferRequest
  schedule: ScheduleView | null
}

export function ScheduleEditorDialog({
  open,
  onOpenChange,
  initialRequest,
  schedule,
}: ScheduleEditorDialogProps) {
  const { t, i18n } = useTranslation()
  const appInfo = useAppStore((state) => state.appInfo)
  const [label, setLabel] = useState(schedule?.label ?? t('scheduleDialog.defaultName'))
  const [cron, setCron] = useState(schedule?.cron ?? '0 2 * * *')
  const [enabled, setEnabled] = useState(schedule?.enabled ?? true)
  const [request, setRequest] = useState<TransferRequest>(() =>
    cloneRequest(schedule?.request ?? initialRequest),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cronPreview = useMemo(() => previewCron(cron, 3), [cron])
  const complete = isRequestComplete(request)
  const requestIssue = complete && appInfo ? getRequestIssue(request, appInfo) : null
  const canSave =
    label.trim().length > 0 &&
    cron.trim().length > 0 &&
    cronPreview.valid &&
    complete &&
    requestIssue === null &&
    !saving

  const validationMessage = !label.trim()
    ? t('scheduleDialog.nameRequired')
    : !cron.trim()
      ? t('errors.cron_required')
      : !cronPreview.valid
        ? t('scheduleDialog.cronInvalid')
        : !complete
          ? t('transfer.summary.incomplete')
          : requestIssue
            ? t(`errors.${requestIssue.code}`)
            : null

  const save = async (): Promise<void> => {
    if (!canSave) return
    setSaving(true)
    setError(null)
    const input: ScheduleInput = {
      label: label.trim(),
      cron: cron.trim(),
      enabled,
      request,
    }
    try {
      if (schedule) {
        await useSchedulesStore.getState().update(schedule.id, input)
        useToastStore.getState().add({ variant: 'success', title: t('schedules.updated') })
      } else {
        await useSchedulesStore.getState().create(input)
        useToastStore.getState().add({ variant: 'success', title: t('schedules.created') })
      }
      onOpenChange(false)
    } catch (saveError) {
      setError(messageForApiError(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={schedule ? t('scheduleDialog.editTitle') : t('scheduleDialog.title')}
      description={t('scheduleDialog.subtitle')}
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            onClick={() => void save()}
            loading={saving}
            disabled={!canSave}
          >
            {schedule ? t('scheduleDialog.saveChanges') : t('scheduleDialog.save')}
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="schedule-name" className="mb-2 block text-xs font-semibold text-ink-2">
              {t('scheduleDialog.name')}
            </label>
            <input
              id="schedule-name"
              type="text"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder={t('scheduleDialog.namePlaceholder')}
              className="input h-11"
              maxLength={120}
            />
          </div>

          <div>
            <label htmlFor="schedule-cron" className="mb-2 block text-xs font-semibold text-ink-2">
              {t('scheduleDialog.cron')}
            </label>
            <input
              id="schedule-cron"
              type="text"
              dir="ltr"
              value={cron}
              onChange={(event) => setCron(event.target.value)}
              placeholder={t('scheduleDialog.cronPlaceholder')}
              spellCheck={false}
              className="input h-11 font-mono text-[13px]"
              maxLength={255}
            />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap gap-2">
            {CRON_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => setCron(preset.value)}
                className="rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-ink-2 transition-colors hover:bg-surface-3 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                {t(`scheduleDialog.quick.${preset.key}`)}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs leading-5 text-ink-3">{t('scheduleDialog.cronHint')}</p>
        </div>

        <div className="rounded-2xl border border-line bg-surface-2/60 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-2">
            <Clock3 className="size-4" aria-hidden="true" />
            {t('scheduleDialog.nextRuns')}
          </div>
          {!cronPreview.valid ? (
            <p className="mt-2 text-xs text-danger">{t('scheduleDialog.cronInvalid')}</p>
          ) : cronPreview.nextRuns.length === 0 ? (
            <p className="mt-2 text-xs text-ink-3">{t('scheduleDialog.noNextRuns')}</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {cronPreview.nextRuns.map((run) => (
                <span
                  key={run}
                  className="rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] text-ink-2"
                >
                  {formatDateTime(run, i18n.language)}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface-2/60 p-4">
          <div>
            <p className="text-sm font-medium text-ink">{t('scheduleDialog.enabled')}</p>
          </div>
          <Switch
            checked={enabled}
            onCheckedChange={setEnabled}
            label={t('scheduleDialog.enabled')}
          />
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold tracking-tight text-ink">
            {t('scheduleDialog.transfer')}
          </h2>
          <TransferFields value={request} onChange={setRequest} />
        </div>

        {(validationMessage || error) && (
          <div className="rounded-2xl border border-danger/25 bg-danger/10 p-4 text-sm leading-6 text-danger">
            {error ?? validationMessage}
          </div>
        )}
      </div>
    </Dialog>
  )
}
