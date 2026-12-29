import { createDefaultTransferRequest } from '@shared/defaults'
import { transferRequestSchema } from '@shared/schemas'
import type { TransferRequest } from '@shared/types'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type RequestUpdate = TransferRequest | ((current: TransferRequest) => TransferRequest)

interface DraftState {
  request: TransferRequest
  revision: number
  setRequest: (update: RequestUpdate) => void
  replaceRequest: (request: TransferRequest) => void
  reset: () => void
}

interface PersistedDraft {
  request?: unknown
  revision?: unknown
}

export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      request: createDefaultTransferRequest(),
      revision: 0,
      setRequest: (update) =>
        set((state) => ({
          request: typeof update === 'function' ? update(state.request) : update,
        })),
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
      partialize: (state) => ({ request: state.request, revision: state.revision }),
      merge: (persisted, current) => {
        const value = persisted as PersistedDraft | undefined
        const parsed = transferRequestSchema.safeParse(value?.request)
        if (!parsed.success) return current
        return {
          ...current,
          request: parsed.data,
          revision: typeof value?.revision === 'number' ? value.revision : 0,
        }
      },
    },
  ),
)
