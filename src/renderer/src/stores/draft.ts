import { createDefaultTransferRequest } from '@shared/defaults'
import { transferRequestSchema } from '@shared/schemas'
import type { TransferRequest } from '@shared/types'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SimpleTransferAction } from '../lib/transfer'

export type RequestUpdate = TransferRequest | ((current: TransferRequest) => TransferRequest)

interface DraftState {
  request: TransferRequest
  simpleAction: SimpleTransferAction
  revision: number
  setRequest: (update: RequestUpdate) => void
  setSimpleAction: (action: SimpleTransferAction) => void
  replaceRequest: (request: TransferRequest) => void
  reset: () => void
}

interface PersistedDraft {
  request?: unknown
  simpleAction?: unknown
  revision?: unknown
}

export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      request: createDefaultTransferRequest(),
      simpleAction: 'copy',
      revision: 0,
      setRequest: (update) =>
        set((state) => ({
          request: typeof update === 'function' ? update(state.request) : update,
        })),
      setSimpleAction: (simpleAction) => set({ simpleAction }),
      replaceRequest: (request) => set((state) => ({ request, revision: state.revision + 1 })),
      reset: () =>
        set((state) => ({
          request: createDefaultTransferRequest(),
          revision: state.revision + 1,
        })),
    }),
    {
      name: 'syncra.draft',
      version: 1,
      partialize: (state) => ({
        request: state.request,
        simpleAction: state.simpleAction,
        revision: state.revision,
      }),
      merge: (persisted, current) => {
        const value = persisted as PersistedDraft | undefined
        const parsed = transferRequestSchema.safeParse(value?.request)
        if (!parsed.success) return current
        return {
          ...current,
          request: parsed.data,
          simpleAction: value?.simpleAction === 'sync' ? 'sync' : 'copy',
          revision: typeof value?.revision === 'number' ? value.revision : 0,
        }
      },
    },
  ),
)
