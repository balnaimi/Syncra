import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import ar from '../locales/ar.json'
import en from '../locales/en.json'

export type Language = 'en' | 'ar'
export type TranslationValues = Record<string, string | number>

interface I18nValue {
  language: Language
  setLanguage: (language: Language) => void
  t: (key: string, values?: TranslationValues) => string
}

const CATALOGS: Record<Language, unknown> = { en, ar }
const STORAGE_KEY = 'syncra.site.language'
const I18nContext = createContext<I18nValue | null>(null)

function resolve(catalog: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((value, segment) => {
    if (value && typeof value === 'object' && segment in value) {
      return (value as Record<string, unknown>)[segment]
    }
    return undefined
  }, catalog)
}

function interpolate(template: string, values?: TranslationValues): string {
  if (!values) return template
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  )
}

function translate(language: Language, key: string, values?: TranslationValues): string {
  const message = resolve(CATALOGS[language], key) ?? resolve(CATALOGS.en, key)
  if (typeof message !== 'string') {
    if (import.meta.env.DEV) console.warn(`Missing translation for "${key}"`)
    return key
  }
  return interpolate(message, values)
}

function initialLanguage(): Language {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

export function SiteI18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(initialLanguage)

  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = language === 'ar' ? 'rtl' : 'ltr'
    document.title = translate(language, 'meta.title')
    const description = document.querySelector('meta[name="description"]')
    if (description) description.setAttribute('content', translate(language, 'meta.description'))
    try {
      window.localStorage.setItem(STORAGE_KEY, language)
    } catch {
      // Private browsing can deny storage; the language still applies for this visit.
    }
  }, [language])

  const t = useCallback(
    (key: string, values?: TranslationValues) => translate(language, key, values),
    [language],
  )

  const value = useMemo<I18nValue>(() => ({ language, setLanguage, t }), [language, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useSiteI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useSiteI18n must be used within SiteI18nProvider')
  return value
}
