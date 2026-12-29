import { IconButton } from '@renderer/components/ui/Button'
import { Tooltip } from '@renderer/components/ui/Tooltip'
import { cn } from '@renderer/lib/cn'
import { useAppStore } from '@renderer/stores/app'
import { countActiveJobs, useJobsStore } from '@renderer/stores/jobs'
import { useUiStore } from '@renderer/stores/ui'
import { LANGUAGES } from '@shared/types'
import { Monitor, Moon, Search, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function Topbar() {
  const { t } = useTranslation()
  const appInfo = useAppStore((state) => state.appInfo)
  const settings = useAppStore((state) => state.settings)
  const cycleTheme = useAppStore((state) => state.cycleTheme)
  const setLanguage = useAppStore((state) => state.setLanguage)
  const jobs = useJobsStore((state) => state.jobs)
  const setView = useUiStore((state) => state.setView)
  const setCommandPaletteOpen = useUiStore((state) => state.setCommandPaletteOpen)

  const activeCount = countActiveJobs(jobs)
  const theme = settings?.theme ?? 'system'
  const shortcut = appInfo?.platform === 'darwin' ? '⌘K' : 'Ctrl K'
  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface/70 px-6 backdrop-blur-2xl lg:px-8">
      <button
        type="button"
        onClick={() => setCommandPaletteOpen(true)}
        className="flex h-9 w-full max-w-[280px] items-center gap-2 rounded-xl border border-line bg-surface-2/70 px-3 text-xs text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-start">{t('topbar.quickActions')}</span>
        <kbd className="kbd">{shortcut}</kbd>
      </button>

      <div className="flex shrink-0 items-center gap-2">
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => setView('activity')}
            className="hidden h-9 items-center gap-2 rounded-xl border border-brand/20 bg-brand-soft px-3 text-xs font-medium text-brand transition-colors hover:bg-brand/15 sm:inline-flex"
          >
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-50" />
              <span className="relative inline-flex size-2 rounded-full bg-brand" />
            </span>
            {t('topbar.activeTransfers', { count: activeCount })}
          </button>
        )}

        <fieldset
          className="m-0 flex h-9 min-w-0 items-center rounded-xl border border-line bg-surface-2/70 p-1"
          aria-label={t('topbar.language')}
        >
          {LANGUAGES.map((language) => {
            const active = settings?.language === language
            const name = t(`languages.${language === 'en' ? 'english' : 'arabic'}`)
            return (
              <button
                key={language}
                type="button"
                aria-pressed={active}
                aria-label={name}
                title={active ? undefined : t('topbar.switchTo', { language: name })}
                onClick={() => void setLanguage(language)}
                className={cn(
                  'h-7 rounded-lg px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                  active ? 'bg-surface text-ink shadow-sm' : 'text-ink-3 hover:text-ink',
                )}
              >
                {language === 'en' ? 'EN' : 'AR'}
              </button>
            )
          })}
        </fieldset>

        <Tooltip content={t('topbar.themeLabel', { theme: t(`theme.${theme}`) })}>
          <IconButton
            label={t('topbar.changeTheme')}
            variant="secondary"
            size="md"
            onClick={() => void cycleTheme()}
          >
            <ThemeIcon className="size-4" aria-hidden="true" />
          </IconButton>
        </Tooltip>
      </div>
    </header>
  )
}
