import { Check } from 'lucide-react'
import { RSYNC_VERSION } from '../lib/constants'
import { useSiteI18n } from '../lib/i18n'

const ENGINE_BADGES = ['bundled', 'remotes', 'verify', 'source'] as const

export function Engine() {
  const { t } = useSiteI18n()
  return (
    <section className="relative pb-20 sm:pb-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="engine-card relative overflow-hidden rounded-3xl border border-white/10 p-7 sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute end-0 top-0 select-none font-mono text-[9rem] font-bold leading-none tracking-[-0.08em] text-white/[0.03] sm:text-[13rem]"
          >
            rsync
          </div>

          <div className="relative grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
            <div>
              <p className="eyebrow">{t('engine.eyebrow')}</p>
              <h2 className="mt-4 max-w-xl text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
                {t('engine.title', { version: RSYNC_VERSION })}
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-ink-2">{t('engine.body')}</p>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2">
              {ENGINE_BADGES.map((key) => (
                <li
                  key={key}
                  className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs leading-5 text-ink-2"
                >
                  <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                  <span>{t(`engine.badges.${key}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
