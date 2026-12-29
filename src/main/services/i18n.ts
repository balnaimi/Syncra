import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import i18next, { type i18n } from 'i18next'
import { LANGUAGES, type Language, type TranslationCatalog } from '../../shared/types'
import { AppError } from '../errors'
import type { Logger } from './logger'

export interface ResolveLocaleDirOptions {
  appPath: string
  resourcesPath?: string
  isPackaged: boolean
  devFallback?: string
}

export function resolveLocaleDir(options: ResolveLocaleDirOptions): string {
  const candidates = options.isPackaged
    ? [join(options.resourcesPath ?? '', 'locales')]
    : [join(options.appPath, 'locales'), options.devFallback ?? join(options.appPath, 'locales')]

  for (const candidate of candidates) {
    if (existsSync(join(candidate, 'en.json'))) return candidate
  }
  return candidates[0] ?? ''
}

function isCatalog(value: unknown): value is TranslationCatalog {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export class MainI18n {
  private readonly instance: i18n
  private readonly localeDir: string
  private readonly logger: Logger
  private readonly catalogs = new Map<Language, TranslationCatalog>()
  private language: Language = 'en'

  constructor(localeDir: string, logger: Logger) {
    this.localeDir = localeDir
    this.logger = logger
    this.instance = i18next.createInstance()
  }

  async init(language: Language): Promise<void> {
    for (const candidate of LANGUAGES) {
      const catalog = this.loadCatalog(candidate)
      if (catalog) this.catalogs.set(candidate, catalog)
    }

    if (!this.catalogs.has('en')) {
      throw new Error(`Syncra could not load the English locale from ${this.localeDir}`)
    }

    const resources: Record<string, { translation: TranslationCatalog }> = {}
    for (const [code, catalog] of this.catalogs) {
      resources[code] = { translation: catalog }
    }

    const requested = this.catalogs.has(language) ? language : 'en'
    this.language = requested

    await this.instance.init({
      resources,
      lng: requested,
      fallbackLng: 'en',
      returnNull: false,
      interpolation: { escapeValue: false },
    })
  }

  getLanguage(): Language {
    return this.language
  }

  hasCatalog(language: Language): boolean {
    return this.catalogs.has(language)
  }

  getCatalog(language: Language): TranslationCatalog | null {
    return this.catalogs.get(language) ?? null
  }

  async setLanguage(language: Language): Promise<void> {
    if (!this.catalogs.has(language)) {
      throw new AppError('locale_unavailable', { params: { language } })
    }
    this.language = language
    await this.instance.changeLanguage(language)
  }

  exists(key: string): boolean {
    return this.instance.exists(key)
  }

  t(key: string, params?: Record<string, string | number>): string {
    if (params) return this.instance.t(key, params)
    return this.instance.t(key)
  }

  private loadCatalog(language: Language): TranslationCatalog | null {
    const filePath = join(this.localeDir, `${language}.json`)
    try {
      const parsed: unknown = JSON.parse(readFileSync(filePath, 'utf8'))
      if (!isCatalog(parsed)) {
        this.logger.error(`Locale file ${filePath} is not an object`)
        return null
      }
      return parsed
    } catch (error) {
      if (language === 'en') {
        this.logger.error(`Could not load locale file ${filePath}`, error)
      } else {
        this.logger.warn(`Could not load locale file ${filePath}`)
      }
      return null
    }
  }
}
