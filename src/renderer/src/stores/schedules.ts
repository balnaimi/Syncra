import i18n from '@renderer/i18n'
import { api } from '@renderer/lib/api'
import { messageForApiError } from '@renderer/lib/errors'
import { useJobsStore } from '@renderer/stores/jobs'
import { useToastStore } from '@renderer/stores/toast'
import { useUiStore } from '@renderer/stores/ui'
import type { ScheduleInput, ScheduleView } from '@shared/types'
import { create } from 'zustand'

interface SchedulesState {
  schedules: ScheduleView[]
  loading: boolean
  load: () => Promise<void>
  setSchedules: (schedules: ScheduleView[]) => void
  create: (input: ScheduleInput) => Promise<ScheduleView>
  update: (id: string, input: ScheduleInput) => Promise<ScheduleView>
  remove: (id: string) => Promise<void>
  setEnabled: (id: string, enabled: boolean) => Promise<void>
  runNow: (id: string) => Promise<void>
}

function showActionError(error: unknown): void {
  useToastStore.getState().add({
    variant: 'error',
    title: i18n.t('toast.actionFailed'),
    description: messageForApiError(error),
  })
}

export const useSchedulesStore = create<SchedulesState>((set) => ({
  schedules: [],
  loading: false,

  load: async () => {
    set({ loading: true })
    try {
      const schedules = await api.schedules.list()
      set({ schedules, loading: false })
    } catch (error) {
      set({ loading: false })
      useToastStore.getState().add({
        variant: 'error',
        title: i18n.t('toast.loadFailed'),
        description: messageForApiError(error),
      })
    }
  },

  setSchedules: (schedules) => set({ schedules }),

  create: async (input) => {
    const created = await api.schedules.create(input)
    set((state) => ({
      // The scheduler broadcasts the new list before the IPC response
      // arrives. Avoid showing the schedule twice in that ordering.
      schedules: state.schedules.some((schedule) => schedule.id === created.id)
        ? state.schedules
        : [...state.schedules, created],
    }))
    return created
  },

  update: async (id, input) => {
    const updated = await api.schedules.update(id, input)
    set((state) => ({
      schedules: state.schedules.map((schedule) => (schedule.id === id ? updated : schedule)),
    }))
    return updated
  },

  remove: async (id) => {
    try {
      await api.schedules.remove(id)
      set((state) => ({ schedules: state.schedules.filter((schedule) => schedule.id !== id) }))
      useToastStore.getState().add({
        variant: 'success',
        title: i18n.t('schedules.deleted'),
      })
    } catch (error) {
      showActionError(error)
    }
  },

  setEnabled: async (id, enabled) => {
    try {
      const schedules = await api.schedules.setEnabled(id, enabled)
      set({ schedules })
    } catch (error) {
      showActionError(error)
    }
  },

  runNow: async (id) => {
    try {
      const job = await api.schedules.runNow(id)
      useJobsStore.getState().upsert(job)
      useUiStore.getState().setView('activity')
    } catch (error) {
      showActionError(error)
    }
  },
}))
