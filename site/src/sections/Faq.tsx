import { ChevronDown } from 'lucide-react'
import { SectionHeading } from '../components/SectionHeading'
import { useSiteI18n } from '../lib/i18n'

const FAQ_KEYS = ['files', 'updates', 'modes', 'rsync', 'platforms', 'license', 'arabic'] as const

export function Faq() {
  const { t } = useSiteI18n()
  return (
    <section id="faq" className="scroll-mt-28 py-16 sm:py-20">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:px-10">
        <SectionHeading
          eyebrow={t('faq.eyebrow')}
          title={t('faq.title')}
          className="lg:sticky lg:top-28 lg:self-start"
        />

        <div className="space-y-3">
          {FAQ_KEYS.map((key, index) => (
            <details
              key={key}
              open={index === 0}
              className="group rounded-2xl border border-white/[0.07] bg-white/[0.02] transition-colors open:border-white/10 open:bg-white/[0.035]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-start text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
                <span>{t(`faq.items.${key}.question`)}</span>
                <ChevronDown
                  className="size-4 shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="px-5 pb-5 text-sm leading-7 text-ink-2">
                {t(`faq.items.${key}.answer`)}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
