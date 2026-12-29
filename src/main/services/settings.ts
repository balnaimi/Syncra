import { z } from 'zod'
import { DEFAULT_PUBLIC_SETTINGS } from '../../shared/defaults'
import {
  closeBehaviorSchema,
  languageSchema,
  settingsPatchSchema,
  themeSchema,
  uiModeSchema,
} from '../../shared/schemas'
import type { AppSettings, PublicSettings } from '../../shared/types'
import { AppError } from '../errors'
import type { Logger } from './logger'
import { JsonStore } from './store'

const storedSettingsSchema = z.object({
  language: languageSchema.catch(DEFAULT_PUBLIC_SETTINGS.language),
  theme: themeSchema.catch(DEFAULT_PUBLIC_SETTINGS.theme),
  closeBehavior: closeBehaviorSchema.catch(DEFAULT_PUBLIC_SETTINGS.closeBehavior),
  notifications: z.boolean().catch(DEFAULT_PUBLIC_SETTINGS.notifications),
  autoUpdate: z.boolean().catch(DEFAULT_PUBLIC_SETTINGS.autoUpdate),
  uiMode: uiModeSchema.catch(DEFAULT_PUBLIC_SETTINGS.uiMode),
  backgroundNotified: z.boolean().catch(false),
})

function defaultSettings(): AppSettings {
  return { ...DEFAULT_PUBLIC_SETTINGS, backgroundNotified: false }
}

export function toPublicSettings(settings: AppSettings): PublicSettings {
  return {
    language: settings.language,
    theme: settings.theme,
    closeBehavior: settings.closeBehavior,
    notifications: settings.notifications,
    autoUpdate: settings.autoUpdate,
    uiMode: settings.uiMode,
  }
}

export class SettingsService {
  private readonly store: JsonStore<AppSettings>
  private readonly logger: Logger

  constructor(filePath: string, logger: Logger) {
    this.logger = logger
    this.store = new JsonStore({
      filePath,
      schema: storedSettingsSchema,
      fallback: defaultSettings,
      logger,
      label: 'settings',
    })
  }

  get(): AppSettings {
    return this.store.read()
  }

  getPublic(): PublicSettings {
    return toPublicSettings(this.get())
  }

  update(patch: unknown): PublicSettings {
    const parsed = settingsPatchSchema.safeParse(patch)
    if (!parsed.success) {
      throw new AppError('invalid_settings', { detail: parsed.error.message })
    }

    const current = this.get()
    const next: AppSettings = { ...current }
    if (parsed.data.language !== undefined) next.language = parsed.data.language
    if (parsed.data.theme !== undefined) next.theme = parsed.data.theme
    if (parsed.data.closeBehavior !== undefined) next.closeBehavior = parsed.data.closeBehavior
    if (parsed.data.notifications !== undefined) next.notifications = parsed.data.notifications
    if (parsed.data.autoUpdate !== undefined) next.autoUpdate = parsed.data.autoUpdate
    if (parsed.data.uiMode !== undefined) next.uiMode = parsed.data.uiMode

    try {
      this.store.write(next)
    } catch (error) {
      this.logger.error('Could not save settings', error)
      throw new AppError('settings_save_failed', { cause: error })
    }
    return toPublicSettings(next)
  }

  wasBackgroundNotified(): boolean {
    return this.get().backgroundNotified
  }

  markBackgroundNotified(): void {
    const current = this.get()
    if (current.backgroundNotified) return
    try {
      this.store.write({ ...current, backgroundNotified: true })
    } catch (error) {
      this.logger.error('Could not save background notification state', error)
    }
  }
}
