import i18n, { changeDocumentLanguage, ensureLocale } from '@renderer/i18n'
import { api } from '@renderer/lib/api'
import { messageForApiError } from '@renderer/lib/errors'
import { useToastStore } from '@renderer/stores/toast'
import type {
  AppInfo,
  CloseBehavior,
  Language,
  PublicSettings,
  ThemePreference,
  UpdateCheck,
} from '@shared/types'
import { create } from 'zustand'

interface AppState {
  settings: PublicSettings | null
  appInfo: AppInfo | null
  autoStart: boolean
  updateCheck: UpdateCheck | null
  checkingUpdates: boolean
  initialized: boolean
  loadAutoStart: () => Promise<void>
  refreshEngine: () => Promise<void>
  checkUpdates: (silent?: boolean) => Promise<void>
  setLanguage: (language: Language) => Promise<void>
  setTheme: (theme: ThemePreference) => Promise<void>
  cycleTheme: () => Promise<void>
  setAutoStart: (enabled: boolean) => Promise<void>
  setCloseBehavior: (behavior: CloseBehavior) => Promise<void>
  setNotifications: (enabled: boolean) => Promise<void>
}

const THEME_ORDER: ThemePreference[] = ['system', 'light', 'dark']

function showError(title: string, error: unknown): void {
  useToastStore.getState().add({
    variant: 'error',
    title,
    description: messageForApiError(error),
  })
}

export const useAppStore = create<AppState>((set, get) => ({
  settings: null,
  appInfo: null,
  autoStart: false,
  updateCheck: null,
  checkingUpdates: false,
  initialized: false,

  loadAutoStart: async () => {
    try {
      const autoStart = await api.settings.getAutoStart()
      set({ autoStart })
    } catch {
      // The startup switch is optional; a failure here is not worth a toast.
    }
  },

  refreshEngine: async () => {
    try {
      const engine = await api.engine.info()
      const appInfo = get().appInfo
      if (appInfo) set({ appInfo: { ...appInfo, engine } })
    } catch (error) {
      showError(i18n.t('toast.actionFailed'), error)
    }
  },

  checkUpdates: async (silent = false) => {
    if (get().checkingUpdates) return
    set({ checkingUpdates: true })
    try {
      const result = await api.app.checkUpdates()
      set({ updateCheck: result })
      if (!silent && result.status === 'error') {
        useToastStore.getState().add({
          variant: 'error',
          title: i18n.t('update.error'),
          description: result.error ?? undefined,
        })
      }
    } catch (error) {
      set({
        updateCheck: {
          status: 'error',
          info: null,
          error: messageForApiError(error),
        },
      })
      if (!silent) showError(i18n.t('update.error'), error)
    } finally {
      set({ checkingUpdates: false })
    }
  },

  setLanguage: async (language) => {
    const current = get().settings
    if (!current || current.language === language) return
    try {
      await ensureLocale(language)
      const next = await api.settings.update({ language })
      await changeDocumentLanguage(language)
      set({ settings: next })
    } catch (error) {
      showError(i18n.t('toast.languageFailed'), error)
    }
  },

  setTheme: async (theme) => {
    const current = get().settings
    if (!current || current.theme === theme) return
    try {
      const next = await api.settings.update({ theme })
      set({ settings: next })
    } catch (error) {
      showError(i18n.t('toast.settingsFailed'), error)
    }
  },

  cycleTheme: async () => {
    const current = get().settings?.theme ?? 'system'
    const index = THEME_ORDER.indexOf(current)
    const next = THEME_ORDER[(index + 1) % THEME_ORDER.length] ?? 'system'
    await get().setTheme(next)
  },

  setAutoStart: async (enabled) => {
    try {
      const autoStart = await api.settings.setAutoStart(enabled)
      set({ autoStart })
    } catch (error) {
      showError(i18n.t('toast.settingsFailed'), error)
    }
  },

  setCloseBehavior: async (closeBehavior) => {
    const current = get().settings
    if (!current || current.closeBehavior === closeBehavior) return
    try {
      const next = await api.settings.update({ closeBehavior })
      set({ settings: next })
    } catch (error) {
      showError(i18n.t('toast.settingsFailed'), error)
    }
  },

  setNotifications: async (notifications) => {
    const current = get().settings
    if (!current || current.notifications === notifications) return
    try {
      const next = await api.settings.update({ notifications })
      set({ settings: next })
    } catch (error) {
      showError(i18n.t('toast.settingsFailed'), error)
    }
  },
}))
