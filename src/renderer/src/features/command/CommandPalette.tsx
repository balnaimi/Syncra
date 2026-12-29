import * as DialogPrimitive from '@radix-ui/react-dialog'
import { api } from '@renderer/lib/api'
import { cn } from '@renderer/lib/cn'
import { messageForApiError } from '@renderer/lib/errors'
import { useAppStore } from '@renderer/stores/app'
import { useToastStore } from '@renderer/stores/toast'
import { useUiStore } from '@renderer/stores/ui'
import { APP_NAME } from '@shared/constants'
import type { AppView } from '@shared/types'
import { isViewAvailable } from '@shared/views'
import {
  Activity,
  ArrowLeftRight,
  Bookmark,
  BookOpen,
  CalendarClock,
  CornerDownLeft,
  ExternalLink,
  History,
  Languages,
  Palette,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
} from 'lucide-react'
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'

type CommandGroup = 'navigation' | 'actions'

interface Command {
  id: string
  group: CommandGroup
  label: string
  hint?: string
  icon: ReactNode
  run: () => void
}

const VIEW_ICONS: Record<AppView, ReactNode> = {
  transfer: <ArrowLeftRight className="size-4" />,
  activity: <Activity className="size-4" />,
  history: <History className="size-4" />,
  schedules: <CalendarClock className="size-4" />,
  presets: <Bookmark className="size-4" />,
  guide: <BookOpen className="size-4" />,
  settings: <Settings className="size-4" />,
}

const VIEWS: AppView[] = [
  'transfer',
  'activity',
  'history',
  'schedules',
  'presets',
  'guide',
  'settings',
]

export function CommandPalette() {
  const { t } = useTranslation()
  const open = useUiStore((state) => state.commandPaletteOpen)
  const setOpen = useUiStore((state) => state.setCommandPaletteOpen)
  const settings = useAppStore((state) => state.settings)
  const appInfo = useAppStore((state) => state.appInfo)
  const uiMode = settings?.uiMode ?? 'simple'
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)

  const commands = useMemo<Command[]>(() => {
    const navigationCommands: Command[] = VIEWS.filter((view) => isViewAvailable(view, uiMode)).map(
      (view) => ({
        id: `view:${view}`,
        group: 'navigation',
        label: t(`navigation.${view}`),
        icon: VIEW_ICONS[view],
        run: () => useUiStore.getState().setView(view),
      }),
    )

    const currentTheme = settings?.theme ?? 'system'
    const targetLanguage = settings?.language === 'ar' ? 'en' : 'ar'
    const targetLanguageLabel = t(`languages.${targetLanguage === 'ar' ? 'arabic' : 'english'}`)
    const targetMode = uiMode === 'simple' ? 'advanced' : 'simple'

    const actionCommands: Command[] = [
      {
        id: 'action:mode',
        group: 'actions',
        label:
          targetMode === 'simple'
            ? t('commandPalette.switchToSimple')
            : t('commandPalette.switchToAdvanced'),
        icon: <SlidersHorizontal className="size-4" />,
        run: () => void useAppStore.getState().setUiMode(targetMode),
      },
      {
        id: 'action:theme',
        group: 'actions',
        label: t('commandPalette.changeTheme'),
        hint: t(`theme.${currentTheme}`),
        icon: <Palette className="size-4" />,
        run: () => void useAppStore.getState().cycleTheme(),
      },
      {
        id: 'action:language',
        group: 'actions',
        label: t('commandPalette.switchLanguage', { language: targetLanguageLabel }),
        icon: <Languages className="size-4" />,
        run: () => void useAppStore.getState().setLanguage(targetLanguage),
      },
      {
        id: 'action:updates',
        group: 'actions',
        label: t('commandPalette.checkUpdates'),
        icon: <RefreshCw className="size-4" />,
        run: () => void useAppStore.getState().checkUpdates(false),
      },
      {
        id: 'action:github',
        group: 'actions',
        label: t('commandPalette.openGitHub'),
        icon: <ExternalLink className="size-4" />,
        run: () => {
          const url = appInfo?.repositoryUrl
          if (!url) return
          void api.app.openExternal(url).catch((error: unknown) => {
            useToastStore.getState().add({
              variant: 'error',
              title: t('toast.actionFailed'),
              description: messageForApiError(error),
            })
          })
        },
      },
    ]

    return [...navigationCommands, ...actionCommands]
  }, [appInfo?.repositoryUrl, settings?.language, settings?.theme, t, uiMode])

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase()
    if (!value) return commands
    return commands.filter((command) =>
      `${command.label} ${command.hint ?? ''}`.toLowerCase().includes(value),
    )
  }, [commands, query])

  useEffect(() => {
    if (open) {
      setQuery('')
      setSelected(0)
    }
  }, [open])

  useEffect(() => {
    if (selected >= filtered.length) setSelected(0)
  }, [filtered.length, selected])

  const execute = (command: Command): void => {
    setOpen(false)
    command.run()
  }

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setSelected((index) => (filtered.length === 0 ? 0 : (index + 1) % filtered.length))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setSelected((index) =>
        filtered.length === 0 ? 0 : (index - 1 + filtered.length) % filtered.length,
      )
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const command = filtered[selected]
      if (command) execute(command)
    }
  }

  const groups: Array<{ key: CommandGroup; commands: Command[] }> = (
    ['navigation', 'actions'] as const
  )
    .map((key) => ({ key, commands: filtered.filter((command) => command.group === key) }))
    .filter((group) => group.commands.length > 0)

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="dialog-overlay" />
        <DialogPrimitive.Content className="dialog-content" data-size="md">
          <DialogPrimitive.Title className="sr-only">
            {t('commandPalette.title')}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            {t('commandPalette.placeholder')}
          </DialogPrimitive.Description>

          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <Search className="size-4 shrink-0 text-ink-3" aria-hidden="true" />
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setSelected(0)
              }}
              onKeyDown={onKeyDown}
              placeholder={t('commandPalette.placeholder')}
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
              role="combobox"
              aria-expanded
              aria-controls="command-list"
              aria-activedescendant={
                filtered[selected] ? `command-${filtered[selected].id}` : undefined
              }
            />
            <kbd className="kbd">Esc</kbd>
          </div>

          <div
            id="command-list"
            className="max-h-[min(60vh,420px)] overflow-y-auto p-2"
            role="listbox"
          >
            {groups.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-ink-3">
                {t('commandPalette.empty')}
              </p>
            ) : (
              groups.map((group) => (
                <div key={group.key} className="mb-1 last:mb-0">
                  <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                    {t(`commandPalette.${group.key}`)}
                  </p>
                  {group.commands.map((command) => {
                    const index = filtered.findIndex((item) => item.id === command.id)
                    const active = index === selected
                    return (
                      <button
                        key={command.id}
                        id={`command-${command.id}`}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onMouseEnter={() => setSelected(index)}
                        onClick={() => execute(command)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                          active
                            ? 'bg-brand-soft text-brand'
                            : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
                        )}
                      >
                        <span
                          className={cn(
                            'flex size-8 shrink-0 items-center justify-center rounded-xl border',
                            active ? 'border-brand/20 bg-brand/10' : 'border-line bg-surface-2/70',
                          )}
                        >
                          {command.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">
                            {command.label}
                          </span>
                          {command.hint && (
                            <span className="mt-0.5 block truncate text-[11px] text-ink-3">
                              {command.hint}
                            </span>
                          )}
                        </span>
                        {active && (
                          <CornerDownLeft className="size-3.5 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    )
                  })}
                </div>
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 text-[11px] text-ink-3">
            <span className="flex items-center gap-1">
              <kbd className="kbd">↑</kbd>
              <kbd className="kbd">↓</kbd>
              {t('commandPalette.navigateHint')}
            </span>
            <span className="flex items-center gap-1">
              <kbd className="kbd">↵</kbd>
              {t('commandPalette.openHint')}
            </span>
            <span className="flex items-center gap-1">
              <kbd className="kbd">Esc</kbd>
              {t('commandPalette.closeHint')}
            </span>
            <span className="ms-auto font-semibold text-ink-3">{APP_NAME}</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
