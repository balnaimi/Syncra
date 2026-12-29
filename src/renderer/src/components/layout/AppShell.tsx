import { ActivityView } from '@renderer/features/activity/ActivityView'
import { GuideView } from '@renderer/features/guide/GuideView'
import { HistoryView } from '@renderer/features/history/HistoryView'
import { PresetsView } from '@renderer/features/presets/PresetsView'
import { SchedulesView } from '@renderer/features/schedules/SchedulesView'
import { SettingsView } from '@renderer/features/settings/SettingsView'
import { SimpleTransferView } from '@renderer/features/transfer/SimpleTransferView'
import { TransferView } from '@renderer/features/transfer/TransferView'
import { useAppStore } from '@renderer/stores/app'
import { useUiStore } from '@renderer/stores/ui'
import { isViewAvailable } from '@shared/views'
import { useEffect, useRef } from 'react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppShell() {
  const view = useUiStore((state) => state.view)
  const uiMode = useAppStore((state) => state.settings?.uiMode ?? 'simple')
  const contentRef = useRef<HTMLDivElement>(null)
  const visibleView = isViewAvailable(view, uiMode) ? view : 'transfer'

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset the scroll position when the view changes
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 })
  }, [visibleView])

  useEffect(() => {
    if (visibleView !== view) useUiStore.getState().setView(visibleView)
  }, [visibleView, view])

  return (
    <div className="app-shell flex h-screen w-screen overflow-hidden">
      <div className="aurora" aria-hidden="true" />
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <div ref={contentRef} className="min-h-0 flex-1 overflow-y-auto">
          <main className="mx-auto w-full max-w-[1500px] px-6 py-6 lg:px-8 lg:py-8">
            {visibleView === 'transfer' &&
              (uiMode === 'simple' ? <SimpleTransferView /> : <TransferView />)}
            {visibleView === 'activity' && <ActivityView />}
            {visibleView === 'history' && <HistoryView />}
            {visibleView === 'schedules' && <SchedulesView />}
            {visibleView === 'presets' && <PresetsView />}
            {visibleView === 'guide' && <GuideView />}
            {visibleView === 'settings' && <SettingsView />}
          </main>
        </div>
      </div>
    </div>
  )
}
