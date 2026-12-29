import { cn } from '../lib/cn'
import { type Language, useSiteI18n } from '../lib/i18n'

const LANGUAGES: Array<{ code: Language; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'ar', label: 'AR' },
]

export function LanguageToggle() {
  const { t, language, setLanguage } = useSiteI18n()
  return (
    <fieldset className="m-0 flex w-fit min-w-0 items-center gap-0.5 rounded-xl border border-white/10 bg-white/[0.03] p-1">
      <legend className="sr-only">{t('nav.language')}</legend>
      {LANGUAGES.map((item) => (
        <button
          key={item.code}
          type="button"
          onClick={() => setLanguage(item.code)}
          aria-label={item.code === 'en' ? t('nav.english') : t('nav.arabic')}
          aria-pressed={language === item.code}
          className={cn(
            'h-7 rounded-lg px-2.5 text-[11px] font-semibold uppercase tracking-wide transition-colors',
            language === item.code ? 'bg-white/10 text-ink shadow-sm' : 'text-ink-3 hover:text-ink',
          )}
        >
          {item.label}
        </button>
      ))}
    </fieldset>
  )
}
