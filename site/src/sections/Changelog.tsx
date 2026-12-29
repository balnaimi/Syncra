import { Check, ExternalLink } from 'lucide-react'
import { APP_VERSION, CHANGELOG_URL, RELEASE_URL } from '../lib/constants'
import { useSiteI18n } from '../lib/i18n'

const HIGHLIGHT_KEYS = ['one', 'two', 'three'] as const

export function Changelog() {
  const { t } = useSiteI18n()
  return (
    <section id="changelog" className="scroll-mt-28 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid gap-8 rounded-3xl border border-white/10 bg-white/[0.02] p-7 sm:p-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="eyebrow">{t('changelog.eyebrow')}</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
              {t('changelog.title', { version: APP_VERSION })}
            </h2>
            <p className="mt-4 text-base leading-7 text-ink-2">{t('changelog.body')}</p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
              <a href={CHANGELOG_URL} target="_blank" rel="noreferrer" className="link">
                {t('changelog.link')}
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              <a href={RELEASE_URL} target="_blank" rel="noreferrer" className="link">
                {t('changelog.release')}
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <ul className="grid gap-3">
            {HIGHLIGHT_KEYS.map((key) => (
              <li
                key={key}
                className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-sm leading-6 text-ink-2"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                <span>{t(`changelog.highlights.${key}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
