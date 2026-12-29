import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import '@fontsource-variable/noto-sans-arabic'
import './styles.css'
import type { Language, TranslationCatalog } from '@shared/types'
import { createRoot } from 'react-dom/client'
import App from './App'
import { initializeI18n } from './i18n'
import { api } from './lib/api'
import { applyThemePreference } from './lib/theme'
import { useAppStore } from './stores/app'

function showBootError(error: unknown): void {
  const boot = document.getElementById('boot')
  if (!boot) return
  boot.removeAttribute('aria-hidden')
  boot.innerHTML = ''
  boot.classList.add('boot-error')

  const title = document.createElement('h1')
  title.textContent = 'Syncra could not start'
  const body = document.createElement('p')
  body.textContent = 'The application files could not be loaded. Reinstall Syncra and try again.'
  const detail = document.createElement('pre')
  detail.textContent = error instanceof Error ? error.message : String(error)
  boot.append(title, body, detail)
}

async function boot(): Promise<void> {
  try {
    const [settings, appInfo, english] = await Promise.all([
      api.settings.get(),
      api.app.info(),
      api.app.locale('en'),
    ])

    let effectiveSettings = settings
    let arabic: TranslationCatalog | null = null
    if (settings.language === 'ar') {
      try {
        arabic = await api.app.locale('ar')
      } catch {
        try {
          effectiveSettings = await api.settings.update({ language: 'en' })
        } catch {
          effectiveSettings = { ...settings, language: 'en' }
        }
      }
    }

    const resources: Partial<Record<Language, TranslationCatalog>> = { en: english }
    if (arabic && effectiveSettings.language === 'ar') resources.ar = arabic

    await initializeI18n(resources, effectiveSettings.language)
    applyThemePreference(effectiveSettings.theme)
    useAppStore.setState({
      settings: effectiveSettings,
      appInfo,
      initialized: true,
    })

    const root = document.getElementById('root')
    if (!root) throw new Error('Syncra could not find the application root')
    createRoot(root).render(<App />)
  } catch (error) {
    showBootError(error)
  }
}

void boot()
