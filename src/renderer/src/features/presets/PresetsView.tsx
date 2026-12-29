import { PageHeader } from '@renderer/components/layout/PageHeader'
import { SummaryChips } from '@renderer/components/transfer/SummaryChips'
import { Button } from '@renderer/components/ui/Button'
import { ConfirmDialog } from '@renderer/components/ui/ConfirmDialog'
import { EmptyState } from '@renderer/components/ui/EmptyState'
import { basenameForPath, formatRelativeTime } from '@renderer/lib/format'
import { useDraftStore } from '@renderer/stores/draft'
import { useLauncherStore } from '@renderer/stores/launcher'
import { usePresetsStore } from '@renderer/stores/presets'
import { useUiStore } from '@renderer/stores/ui'
import type { Preset } from '@shared/types'
import { Bookmark, Play, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

function PresetCard({ preset }: { preset: Preset }) {
  const { t, i18n } = useTranslation()
  const replaceRequest = useDraftStore((state) => state.replaceRequest)
  const setView = useUiStore((state) => state.setView)
  const launch = useLauncherStore((state) => state.launch)
  const remove = usePresetsStore((state) => state.remove)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const load = (): void => {
    replaceRequest(preset.request)
    setView('transfer')
  }

  return (
    <article className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface-2 text-ink-2">
            <Bookmark className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 dir="auto" className="truncate text-sm font-semibold tracking-tight text-ink">
              {preset.name}
            </h3>
            <p className="mt-1 text-xs text-ink-3">
              {t('presets.savedAt', {
                time: formatRelativeTime(preset.updatedAt, i18n.language),
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={load}>
            {t('presets.load')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Play className="size-3.5" />}
            onClick={() => launch({ request: preset.request, label: preset.name })}
          >
            {t('presets.runNow')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="size-3.5" />}
            onClick={() => setDeleteOpen(true)}
          >
            {t('presets.delete')}
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl border border-line bg-surface-2/60 p-4">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
            {t('transfer.paths')}
          </p>
          <p
            dir="ltr"
            className="mt-1 truncate font-mono text-[11px] text-ink-2"
            title={preset.request.source}
          >
            {basenameForPath(preset.request.source)}
          </p>
          <p
            dir="ltr"
            className="mt-1 truncate font-mono text-[11px] text-ink-3"
            title={preset.request.destination}
          >
            {preset.request.destination}
          </p>
        </div>
        <SummaryChips request={preset.request} />
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('presets.deleteTitle')}
        description={t('presets.deleteBody')}
        confirmLabel={t('common.delete')}
        variant="danger"
        onConfirm={() => remove(preset.id)}
      />
    </article>
  )
}

export function PresetsView() {
  const { t } = useTranslation()
  const presets = usePresetsStore((state) => state.presets)
  const setView = useUiStore((state) => state.setView)

  return (
    <div className="page-enter">
      <PageHeader
        title={t('presets.title')}
        subtitle={t('presets.subtitle')}
        actions={
          <Button
            variant="primary"
            icon={<Plus className="size-4" />}
            onClick={() => setView('transfer')}
          >
            {t('navigation.transfer')}
          </Button>
        }
      />

      {presets.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="size-6" aria-hidden="true" />}
          title={t('presets.emptyTitle')}
          description={t('presets.emptyBody')}
          action={
            <Button
              variant="secondary"
              icon={<Plus className="size-4" />}
              onClick={() => setView('transfer')}
            >
              {t('presets.emptyAction')}
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {presets.map((preset) => (
            <PresetCard key={preset.id} preset={preset} />
          ))}
        </div>
      )}
    </div>
  )
}
