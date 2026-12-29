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
  UiMode,
  UpdateCheck,
} from '@shared/types'
import { create } from 'zustand'

export type UpdateInstallStatus = 'idle' | 'installing' | 'installed' | 'error'

export interface UpdateInstallState {
  status: UpdateInstallStatus
  version: string | null
  error: string | null
}

interface AppState {
  settings: PublicSettings | null
  appInfo: AppInfo | null
  autoStart: boolean
  updateCheck: UpdateCheck | null
  checkingUpdates: boolean
  updateInstall: UpdateInstallState
  initialized: boolean
  loadAutoStart: () => Promise<void>
  refreshEngine: () => Promise<void>
  checkUpdates: (silent?: boolean) => Promise<void>
  installUpdate: () => Promise<void>
  setAutoUpdate: (enabled: boolean) => Promise<void>
  setUiMode: (uiMode: UiMode) => Promise<void>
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
  updateInstall: { status: 'idle', version: null, error: null },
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
      const installed = get().updateInstall
      if (
        result.status === 'available' &&
        result.info &&
        installed.status === 'installed' &&
        installed.version !== result.info.latestVersion
      ) {
        set({ updateInstall: { status: 'idle', version: null, error: null } })
      }
      const state = get()
      if (
        result.status === 'available' &&
        result.info &&
        state.settings?.autoUpdate &&
        state.appInfo?.updateSupported &&
        state.updateInstall.status !== 'installed' &&
        state.updateInstall.status !== 'installing'
      ) {
        // Give the check button its state back before the long download starts.
        set({ checkingUpdates: false })
        await state.installUpdate()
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

  installUpdate: async () => {
    const state = get()
    if (state.updateInstall.status === 'installing') return
    if (!state.appInfo?.updateSupported) {
      set({
        updateInstall: {
          status: 'error',
          version: state.updateCheck?.info?.latestVersion ?? null,
          error: i18n.t('errors.update_unsupported'),
        },
      })
      return
    }

    const version = state.updateCheck?.info?.latestVersion ?? null
    set({ updateInstall: { status: 'installing', version, error: null } })
    try {
      const result = await api.app.installUpdate()
      if (result.status === 'installed') {
        set({ updateInstall: { status: 'installed', version: result.version, error: null } })
        useToastStore.getState().add({
          variant: 'success',
          title: i18n.t('update.installedTitle', { version: result.version }),
          description: i18n.t('update.installedBody'),
        })
      } else {
        set({ updateInstall: { status: 'idle', version: null, error: null } })
      }
    } catch (error) {
      const message = messageForApiError(error)
      set({ updateInstall: { status: 'error', version, error: message } })
      useToastStore.getState().add({
        variant: 'error',
        title: i18n.t('update.installFailed'),
        description: message,
      })
    }
  },

  setAutoUpdate: async (autoUpdate) => {
    const current = get().settings
    if (!current || current.autoUpdate === autoUpdate) return
    try {
      const next = await api.settings.update({ autoUpdate })
      set({ settings: next })
      if (autoUpdate && get().appInfo?.updateSupported) {
        const state = get()
        if (
          state.updateCheck?.status === 'available' &&
          state.updateInstall.status !== 'installed'
        ) {
          void state.installUpdate()
        } else if (!state.updateCheck || state.updateCheck.status === 'error') {
          void state.checkUpdates(true)
        }
      }
    } catch (error) {
      showError(i18n.t('toast.settingsFailed'), error)
    }
  },

  setUiMode: async (uiMode) => {
    const current = get().settings
    if (!current || current.uiMode === uiMode) return
    try {
      const next = await api.settings.update({ uiMode })
      set({ settings: next })
    } catch (error) {
      showError(i18n.t('toast.settingsFailed'), error)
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
