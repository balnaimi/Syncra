import ErrorBoundary from '@renderer/components/ErrorBoundary'
import { AppShell } from '@renderer/components/layout/AppShell'
import { Toaster } from '@renderer/components/ui/Toaster'
import { TooltipProvider } from '@renderer/components/ui/Tooltip'
import { CommandPalette } from '@renderer/features/command/CommandPalette'
import { TransferConfirmDialog } from '@renderer/features/transfer/TransferConfirmDialog'
import { ensureLocale } from '@renderer/i18n'
import { onJobEvent, onNavigate, onSchedulesChanged } from '@renderer/lib/api'
import { applyThemePreference } from '@renderer/lib/theme'
import { useAppStore } from '@renderer/stores/app'
import { useHistoryStore } from '@renderer/stores/history'
import { useJobsStore } from '@renderer/stores/jobs'
import { usePresetsStore } from '@renderer/stores/presets'
import { useSchedulesStore } from '@renderer/stores/schedules'
import { useUiStore } from '@renderer/stores/ui'
import { useEffect } from 'react'

export default function App() {
  const theme = useAppStore((state) => state.settings?.theme)

  useEffect(() => {
    document.getElementById('boot')?.remove()

    const offJob = onJobEvent((event) => useJobsStore.getState().applyEvent(event))
    const offSchedules = onSchedulesChanged((schedules) =>
      useSchedulesStore.getState().setSchedules(schedules),
    )
    const offNavigate = onNavigate((view) => useUiStore.getState().setView(view))

    void useJobsStore.getState().load()
    void useHistoryStore.getState().load()
    void usePresetsStore.getState().load()
    void useSchedulesStore.getState().load()
    void useAppStore.getState().loadAutoStart()
    void useAppStore.getState().refreshEngine()
    void useAppStore.getState().checkUpdates(true)

    const onKeyDown = (event: KeyboardEvent): void => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      const ui = useUiStore.getState()
      ui.setCommandPaletteOpen(!ui.commandPaletteOpen)
    }
    window.addEventListener('keydown', onKeyDown)

    const preloadTimer = window.setTimeout(() => {
      const language = useAppStore.getState().settings?.language
      if (!language) return
      const other = language === 'en' ? 'ar' : 'en'
      void ensureLocale(other).catch(() => undefined)
    }, 1200)

    return () => {
      offJob()
      offSchedules()
      offNavigate()
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(preloadTimer)
    }
  }, [])

  useEffect(() => {
    if (!theme) return
    applyThemePreference(theme)
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = (): void => applyThemePreference(theme)
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])

  return (
    <ErrorBoundary>
      <TooltipProvider>
        <AppShell />
        <CommandPalette />
        <TransferConfirmDialog />
        <Toaster />
      </TooltipProvider>
    </ErrorBoundary>
  )
}
