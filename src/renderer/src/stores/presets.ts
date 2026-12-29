import i18n from '@renderer/i18n'
import { api } from '@renderer/lib/api'
import { messageForApiError } from '@renderer/lib/errors'
import { useToastStore } from '@renderer/stores/toast'
import type { Preset, PresetSaveResult, TransferRequest } from '@shared/types'
import { create } from 'zustand'

interface PresetsState {
  presets: Preset[]
  loading: boolean
  load: () => Promise<void>
  save: (name: string, request: TransferRequest) => Promise<PresetSaveResult>
  remove: (id: string) => Promise<void>
}

export const usePresetsStore = create<PresetsState>((set) => ({
  presets: [],
  loading: false,

  load: async () => {
    set({ loading: true })
    try {
      const presets = await api.presets.list()
      set({ presets, loading: false })
    } catch (error) {
      set({ loading: false })
      useToastStore.getState().add({
        variant: 'error',
        title: i18n.t('toast.loadFailed'),
        description: messageForApiError(error),
      })
    }
  },

  save: async (name, request) => {
    const result = await api.presets.save(name, request)
    set((state) => ({
      presets: [result.preset, ...state.presets.filter((preset) => preset.id !== result.preset.id)],
    }))
    return result
  },

  remove: async (id) => {
    try {
      await api.presets.remove(id)
      set((state) => ({ presets: state.presets.filter((preset) => preset.id !== id) }))
      useToastStore.getState().add({
        variant: 'success',
        title: i18n.t('presets.deleted'),
      })
    } catch (error) {
      useToastStore.getState().add({
        variant: 'error',
        title: i18n.t('toast.actionFailed'),
        description: messageForApiError(error),
      })
    }
  },
}))
