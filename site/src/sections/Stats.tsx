import { useSiteI18n } from '../lib/i18n'

const STAT_KEYS = ['modes', 'conflicts', 'telemetry', 'languages'] as const

export function Stats() {
  const { t } = useSiteI18n()
  return (
    <section className="relative">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/5 bg-white/5 md:grid-cols-4">
          {STAT_KEYS.map((key) => (
            <div key={key} className="bg-canvas/90 px-5 py-6 text-center sm:py-7">
              <div className="text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">
                {t(`stats.${key}.value`)}
              </div>
              <div className="mt-1.5 text-xs font-medium text-ink-3">{t(`stats.${key}.label`)}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
