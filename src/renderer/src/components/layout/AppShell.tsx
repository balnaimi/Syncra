import { ActivityView } from '@renderer/features/activity/ActivityView'
import { HistoryView } from '@renderer/features/history/HistoryView'
import { PresetsView } from '@renderer/features/presets/PresetsView'
import { SchedulesView } from '@renderer/features/schedules/SchedulesView'
import { SettingsView } from '@renderer/features/settings/SettingsView'
import { TransferView } from '@renderer/features/transfer/TransferView'
import { useUiStore } from '@renderer/stores/ui'
import { useEffect, useRef } from 'react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppShell() {
  const view = useUiStore((state) => state.view)
  const contentRef = useRef<HTMLDivElement>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset the scroll position when the view changes
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 })
  }, [view])

  return (
    <div className="app-shell flex h-screen w-screen overflow-hidden">
      <div className="aurora" aria-hidden="true" />
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <div ref={contentRef} className="min-h-0 flex-1 overflow-y-auto">
          <main className="mx-auto w-full max-w-[1500px] px-6 py-6 lg:px-8 lg:py-8">
            {view === 'transfer' && <TransferView />}
            {view === 'activity' && <ActivityView />}
            {view === 'history' && <HistoryView />}
            {view === 'schedules' && <SchedulesView />}
            {view === 'presets' && <PresetsView />}
            {view === 'settings' && <SettingsView />}
          </main>
        </div>
      </div>
    </div>
  )
}
