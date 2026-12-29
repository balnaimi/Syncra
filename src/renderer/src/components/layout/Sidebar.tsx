import { cn } from '@renderer/lib/cn'
import { useAppStore } from '@renderer/stores/app'
import { countActiveJobs, useJobsStore } from '@renderer/stores/jobs'
import { useUiStore } from '@renderer/stores/ui'
import { type AppView, UI_MODES } from '@shared/types'
import { isViewAvailable } from '@shared/views'
import {
  Activity,
  ArrowLeftRight,
  Bookmark,
  BookOpen,
  CalendarClock,
  Download,
  History,
  Settings,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Brand } from './Brand'

const VIEW_ICONS: Record<AppView, ReactNode> = {
  transfer: <ArrowLeftRight className="size-[18px]" />,
  activity: <Activity className="size-[18px]" />,
  history: <History className="size-[18px]" />,
  schedules: <CalendarClock className="size-[18px]" />,
  presets: <Bookmark className="size-[18px]" />,
  guide: <BookOpen className="size-[18px]" />,
  settings: <Settings className="size-[18px]" />,
}

const GROUPS: Array<{ key: 'workspace' | 'automation' | 'help' | 'system'; views: AppView[] }> = [
  { key: 'workspace', views: ['transfer', 'activity', 'history'] },
  { key: 'automation', views: ['schedules', 'presets'] },
  { key: 'help', views: ['guide'] },
  { key: 'system', views: ['settings'] },
]

export function Sidebar() {
  const { t } = useTranslation()
  const view = useUiStore((state) => state.view)
  const setView = useUiStore((state) => state.setView)
  const appInfo = useAppStore((state) => state.appInfo)
  const updateCheck = useAppStore((state) => state.updateCheck)
  const uiMode = useAppStore((state) => state.settings?.uiMode ?? 'simple')
  const setUiMode = useAppStore((state) => state.setUiMode)
  const jobs = useJobsStore((state) => state.jobs)

  const activeCount = countActiveJobs(jobs)
  const updateVersion =
    updateCheck?.status === 'available' ? (updateCheck.info?.latestVersion ?? null) : null
  const visibleGroups = GROUPS.map((group) => ({
    ...group,
    // Simple mode hides the more advanced pages and keeps only the essentials.
    views: group.views.filter((item) => isViewAvailable(item, uiMode)),
  })).filter((group) => group.views.length > 0)

  return (
    <aside className="flex w-[244px] shrink-0 flex-col border-e border-line bg-surface/80 backdrop-blur-2xl">
      <div className="flex h-16 items-center px-5">
        <Brand />
      </div>

      <div className="border-b border-line px-3 py-3">
        <fieldset className="m-0 grid min-w-0 grid-cols-2 gap-1 rounded-xl border border-line bg-surface-2/70 p-1">
          <legend className="sr-only">{t('uiMode.label')}</legend>
          {UI_MODES.map((mode) => {
            const active = uiMode === mode
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => void setUiMode(mode)}
                className={cn(
                  'h-8 rounded-lg px-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                  active ? 'bg-surface text-ink shadow-sm' : 'text-ink-3 hover:text-ink',
                )}
              >
                {t(`uiMode.${mode}`)}
              </button>
            )
          })}
        </fieldset>
      </div>

      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-3">
        {visibleGroups.map((group) => (
          <div key={group.key} className="mb-4 last:mb-0">
            <p className="eyebrow px-3 pb-2 pt-1 text-[10px]">{t(`navigation.${group.key}`)}</p>
            <div className="space-y-1">
              {group.views.map((item) => {
                const active = view === item
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setView(item)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                      active
                        ? 'bg-brand-soft text-brand'
                        : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
                    )}
                  >
                    <span
                      className={cn(
                        'shrink-0 transition-colors',
                        active ? 'text-brand' : 'text-ink-3 group-hover:text-ink-2',
                      )}
                    >
                      {VIEW_ICONS[item]}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{t(`navigation.${item}`)}</span>
                    {item === 'activity' && activeCount > 0 && (
                      <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold leading-4 text-brand-foreground">
                        {activeCount}
                      </span>
                    )}
                    {item === 'settings' && updateVersion && (
                      <span
                        className="size-1.5 shrink-0 rounded-full bg-brand"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-4">
        {updateVersion && (
          <button
            type="button"
            onClick={() => setView('settings')}
            className="mb-3 flex w-full items-center gap-2 rounded-xl border border-brand/20 bg-brand-soft px-3 py-2 text-start text-xs font-medium text-brand transition-colors hover:bg-brand/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <Download className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">
              {t('sidebar.updateAvailable', { version: updateVersion })}
            </span>
          </button>
        )}
        <p className="text-[11px] text-ink-3">
          {t('sidebar.version', { version: appInfo?.version ?? '—' })}
        </p>
      </div>
    </aside>
  )
}
