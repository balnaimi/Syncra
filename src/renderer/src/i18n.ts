import type { Language, TranslationCatalog } from '@shared/types'
import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import { api } from './lib/api'

export function applyDocumentLanguage(language: Language): void {
  document.documentElement.lang = language
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
}

export async function initializeI18n(
  resources: Partial<Record<Language, TranslationCatalog>>,
  language: Language,
): Promise<void> {
  const formatted: Record<string, { translation: TranslationCatalog }> = {}
  for (const code of ['en', 'ar'] as const) {
    const catalog = resources[code]
    if (catalog) formatted[code] = { translation: catalog }
  }

  await i18next.use(initReactI18next).init({
    resources: formatted,
    lng: language,
    fallbackLng: 'en',
    supportedLngs: ['en', 'ar'],
    returnNull: false,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  })

  applyDocumentLanguage(language)
}

export async function ensureLocale(language: Language): Promise<void> {
  if (i18next.hasResourceBundle(language, 'translation')) return
  const catalog = await api.app.locale(language)
  i18next.addResourceBundle(language, 'translation', catalog, true, true)
}

export async function changeDocumentLanguage(language: Language): Promise<void> {
  await i18next.changeLanguage(language)
  applyDocumentLanguage(language)
}

export default i18next
