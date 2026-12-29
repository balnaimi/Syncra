import i18n from '@renderer/i18n'
import { api } from '@renderer/lib/api'
import { messageForApiError } from '@renderer/lib/errors'
import { useToastStore } from '@renderer/stores/toast'
import type { HistoryEntry } from '@shared/types'
import { create } from 'zustand'

interface HistoryState {
  entries: HistoryEntry[]
  loading: boolean
  load: () => Promise<void>
  clear: () => Promise<void>
  exportCsv: () => Promise<void>
}

let requestSequence = 0

export const useHistoryStore = create<HistoryState>((set) => ({
  entries: [],
  loading: false,

  load: async () => {
    const sequence = ++requestSequence
    set({ loading: true })
    try {
      const entries = await api.history.list()
      if (sequence === requestSequence) set({ entries, loading: false })
    } catch (error) {
      if (sequence === requestSequence) set({ loading: false })
      useToastStore.getState().add({
        variant: 'error',
        title: i18n.t('toast.loadFailed'),
        description: messageForApiError(error),
      })
    }
  },

  clear: async () => {
    try {
      await api.history.clear()
      set({ entries: [] })
      useToastStore.getState().add({
        variant: 'success',
        title: i18n.t('history.cleared'),
      })
    } catch (error) {
      useToastStore.getState().add({
        variant: 'error',
        title: i18n.t('toast.actionFailed'),
        description: messageForApiError(error),
      })
    }
  },

  exportCsv: async () => {
    try {
      const result = await api.history.exportCsv()
      if (result.saved) {
        useToastStore.getState().add({
          variant: 'success',
          title: i18n.t('history.exported'),
          description: result.path ?? undefined,
        })
      }
    } catch (error) {
      useToastStore.getState().add({
        variant: 'error',
        title: i18n.t('history.exportFailed'),
        description: messageForApiError(error),
      })
    }
  },
}))
