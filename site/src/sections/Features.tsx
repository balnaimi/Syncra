import {
  Activity,
  CalendarClock,
  Copy,
  History,
  Languages,
  Lock,
  Server,
  Shield,
  ShieldCheck,
} from 'lucide-react'
import { SectionHeading } from '../components/SectionHeading'
import { useSiteI18n } from '../lib/i18n'

const FEATURES = [
  { key: 'modes', icon: Copy },
  { key: 'live', icon: Activity },
  { key: 'verify', icon: ShieldCheck },
  { key: 'schedules', icon: CalendarClock },
  { key: 'history', icon: History },
  { key: 'remotes', icon: Server },
  { key: 'privacy', icon: Lock },
  { key: 'security', icon: Shield },
  { key: 'bilingual', icon: Languages },
]

export function Features() {
  const { t } = useSiteI18n()
  return (
    <section id="features" className="scroll-mt-28 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeading
          align="center"
          eyebrow={t('features.eyebrow')}
          title={t('features.title')}
          body={t('features.body')}
        />

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon
            return (
              <article key={feature.key} className="feature-card">
                <span className="icon-tile">
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-[15px] font-semibold tracking-[-0.01em] text-ink">
                  {t(`features.items.${feature.key}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-7 text-ink-2">
                  {t(`features.items.${feature.key}.body`)}
                </p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
