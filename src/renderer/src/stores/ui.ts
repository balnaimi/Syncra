import type { AppView } from '@shared/types'
import { create } from 'zustand'

interface UiState {
  view: AppView
  setView: (view: AppView) => void
  commandPaletteOpen: boolean
  setCommandPaletteOpen: (open: boolean) => void
}

export const useUiStore = create<UiState>((set) => ({
  view: 'transfer',
  setView: (view) => set({ view, commandPaletteOpen: false }),
  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
}))
