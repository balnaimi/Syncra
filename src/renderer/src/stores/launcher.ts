import i18n from '@renderer/i18n'
import { api } from '@renderer/lib/api'
import { messageForApiError } from '@renderer/lib/errors'
import { useJobsStore } from '@renderer/stores/jobs'
import { useToastStore } from '@renderer/stores/toast'
import { useUiStore } from '@renderer/stores/ui'
import { isDestructiveMode } from '@shared/transfers'
import type { TransferStartInput } from '@shared/types'
import { create } from 'zustand'

interface LauncherState {
  pending: TransferStartInput | null
  launch: (input: TransferStartInput) => void
  confirm: () => void
  cancel: () => void
}

async function executeTransfer(input: TransferStartInput): Promise<void> {
  try {
    const job = await api.transfers.start(input)
    useJobsStore.getState().upsert(job)
    useUiStore.getState().setView('activity')
  } catch (error) {
    useToastStore.getState().add({
      variant: 'error',
      title: i18n.t('toast.startFailed'),
      description: messageForApiError(error),
    })
  }
}

export const useLauncherStore = create<LauncherState>((set, get) => ({
  pending: null,
  launch: (input) => {
    if (isDestructiveMode(input.request.options.mode) && !input.request.options.dryRun) {
      set({ pending: input })
      return
    }
    void executeTransfer(input)
  },
  confirm: () => {
    const pending = get().pending
    set({ pending: null })
    if (pending) void executeTransfer(pending)
  },
  cancel: () => set({ pending: null }),
}))
