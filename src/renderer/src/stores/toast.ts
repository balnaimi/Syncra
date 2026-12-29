import { create } from 'zustand'

export type ToastVariant = 'success' | 'error' | 'info'

export interface ToastMessage {
  id: string
  variant: ToastVariant
  title: string
  description?: string
}

export interface ToastInput {
  variant: ToastVariant
  title: string
  description?: string
  durationMs?: number
}

interface ToastState {
  toasts: ToastMessage[]
  add: (input: ToastInput) => void
  remove: (id: string) => void
}

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  add: (input) => {
    const id = crypto.randomUUID()
    const { durationMs, ...message } = input
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, ...message }],
    }))
    window.setTimeout(
      () => get().remove(id),
      durationMs ?? (input.variant === 'error' ? 6500 : 4200),
    )
  },
  remove: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
}))
