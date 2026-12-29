import { PageHeader } from '@renderer/components/layout/PageHeader'
import { Badge } from '@renderer/components/ui/Badge'
import { Button } from '@renderer/components/ui/Button'
import { ConfirmDialog } from '@renderer/components/ui/ConfirmDialog'
import { EmptyState } from '@renderer/components/ui/EmptyState'
import { ModeBadge, StatusBadge } from '@renderer/components/ui/StatusBadge'
import { cn } from '@renderer/lib/cn'
import {
  basenameForPath,
  formatBytes,
  formatDateTime,
  formatDuration,
  formatNumber,
} from '@renderer/lib/format'
import { useHistoryStore } from '@renderer/stores/history'
import { useUiStore } from '@renderer/stores/ui'
import type { HistoryEntry, TerminalJobStatus } from '@shared/types'
import { Download, History, LoaderCircle, Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

type StatusFilter = 'all' | TerminalJobStatus

const FILTERS: StatusFilter[] = ['all', 'completed', 'failed', 'canceled']

function filterLabelKey(filter: StatusFilter): string {
  return filter === 'all' ? 'history.filterAll' : `status.${filter}`
}

function matchesQuery(entry: HistoryEntry, query: string): boolean {
  if (!query) return true
  const haystack = `${entry.label ?? ''}\n${entry.source}\n${entry.destination}`.toLowerCase()
  return haystack.includes(query)
}

export function HistoryView() {
  const { t, i18n } = useTranslation()
  const entries = useHistoryStore((state) => state.entries)
  const loading = useHistoryStore((state) => state.loading)
  const clear = useHistoryStore((state) => state.clear)
  const exportCsv = useHistoryStore((state) => state.exportCsv)
  const setView = useUiStore((state) => state.setView)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [clearOpen, setClearOpen] = useState(false)

  const query = search.trim().toLowerCase()
  const filtered = entries.filter(
    (entry) =>
      (statusFilter === 'all' || entry.status === statusFilter) && matchesQuery(entry, query),
  )

  return (
    <div className="page-enter">
      <PageHeader
        title={t('history.title')}
        subtitle={t('history.subtitle')}
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Download className="size-4" />}
              disabled={entries.length === 0}
              onClick={() => void exportCsv()}
            >
              {t('history.export')}
            </Button>
            <Button
              variant="danger"
              icon={<Trash2 className="size-4" />}
              disabled={entries.length === 0}
              onClick={() => setClearOpen(true)}
            >
              {t('history.clear')}
            </Button>
          </>
        }
      />

      {loading && entries.length === 0 ? (
        <div className="flex items-center justify-center rounded-3xl border border-dashed border-line py-20 text-sm text-ink-3">
          <LoaderCircle className="me-2 size-4 animate-spin" aria-hidden="true" />
          {t('common.loading')}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<History className="size-6" aria-hidden="true" />}
          title={t('history.emptyTitle')}
          description={t('history.emptyBody')}
          action={
            <Button
              variant="secondary"
              icon={<Plus className="size-4" />}
              onClick={() => setView('transfer')}
            >
              {t('navigation.transfer')}
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full max-w-sm">
              <Search
                className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-ink-3"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('history.searchPlaceholder')}
                className="input h-10 ps-9"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={statusFilter === filter}
                  onClick={() => setStatusFilter(filter)}
                  className={cn(
                    'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                    statusFilter === filter
                      ? 'border-brand/35 bg-brand-soft text-brand'
                      : 'border-line bg-surface-2 text-ink-2 hover:bg-surface-3 hover:text-ink',
                  )}
                >
                  {t(filterLabelKey(filter))}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center text-sm text-ink-3">
              {t('history.noResults')}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-start text-sm">
                  <thead className="border-b border-line bg-surface-2/60">
                    <tr>
                      <th className="px-4 py-3 text-start text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                        {t('history.columns.started')}
                      </th>
                      <th className="px-4 py-3 text-start text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                        {t('history.columns.transfer')}
                      </th>
                      <th className="px-4 py-3 text-start text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                        {t('history.columns.mode')}
                      </th>
                      <th className="px-4 py-3 text-start text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                        {t('history.columns.status')}
                      </th>
                      <th className="px-4 py-3 text-end text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                        {t('history.columns.files')}
                      </th>
                      <th className="px-4 py-3 text-end text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                        {t('history.columns.size')}
                      </th>
                      <th className="px-4 py-3 text-end text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                        {t('history.columns.duration')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((entry) => (
                      <tr
                        key={entry.id}
                        className="border-b border-line/70 transition-colors last:border-0 hover:bg-surface-2/50"
                      >
                        <td className="whitespace-nowrap px-4 py-3 align-top text-xs text-ink-2">
                          {formatDateTime(entry.startedAt, i18n.language)}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="max-w-[320px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p dir="auto" className="truncate text-xs font-medium text-ink">
                                {entry.label ??
                                  `${basenameForPath(entry.source)} → ${basenameForPath(entry.destination)}`}
                              </p>
                              {entry.scheduled && (
                                <Badge tone="brand">{t('chips.scheduled')}</Badge>
                              )}
                              {entry.dryRun && <Badge tone="warning">{t('chips.preview')}</Badge>}
                            </div>
                            <p
                              dir="ltr"
                              className="mt-1 truncate font-mono text-[10px] text-ink-3"
                              title={`${entry.source} → ${entry.destination}`}
                            >
                              {entry.source} → {entry.destination}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <ModeBadge mode={entry.mode} />
                        </td>
                        <td className="px-4 py-3 align-top">
                          <StatusBadge status={entry.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-end align-top text-xs text-ink-2">
                          <bdi dir="ltr">{formatNumber(entry.filesTransferred, i18n.language)}</bdi>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-end align-top text-xs text-ink-2">
                          <bdi dir="ltr">{formatBytes(entry.bytesTransferred)}</bdi>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-end align-top text-xs text-ink-2">
                          <bdi dir="ltr">{formatDuration(entry.durationMs)}</bdi>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title={t('history.clearTitle')}
        description={t('history.clearBody')}
        confirmLabel={t('history.clear')}
        variant="danger"
        onConfirm={clear}
      />
    </div>
  )
}
