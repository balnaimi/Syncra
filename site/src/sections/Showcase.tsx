import { Activity, CalendarClock, Copy, History, Languages, Settings } from 'lucide-react'
import { useState } from 'react'
import { SectionHeading } from '../components/SectionHeading'
import { useSiteI18n } from '../lib/i18n'

const SHOTS = [
  { key: 'transfer', icon: Copy, file: 'transfer-light.png' },
  { key: 'activity', icon: Activity, file: 'activity.png' },
  { key: 'history', icon: History, file: 'history.png' },
  { key: 'schedules', icon: CalendarClock, file: 'schedules.png' },
  { key: 'settings', icon: Settings, file: 'settings.png' },
  { key: 'rtl', icon: Languages, file: 'transfer-ar.png' },
] as const

type ShotKey = (typeof SHOTS)[number]['key']

export function Showcase() {
  const { t } = useSiteI18n()
  const [activeKey, setActiveKey] = useState<ShotKey>('transfer')
  const activeShot = SHOTS.find((shot) => shot.key === activeKey) ?? SHOTS[0]

  return (
    <section id="screenshots" className="scroll-mt-28 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeading
          eyebrow={t('showcase.eyebrow')}
          title={t('showcase.title')}
          body={t('showcase.body')}
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
          <fieldset className="m-0 flex min-w-0 gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            <legend className="sr-only">{t('showcase.shotsLabel')}</legend>
            {SHOTS.map((shot) => {
              const Icon = shot.icon
              return (
                <button
                  key={shot.key}
                  type="button"
                  aria-pressed={activeKey === shot.key}
                  aria-controls="showcase-panel"
                  onClick={() => setActiveKey(shot.key)}
                  className="shot-tab"
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{t(`showcase.shots.${shot.key}`)}</span>
                </button>
              )
            })}
          </fieldset>

          <div id="showcase-panel" className="min-w-0">
            <figure>
              <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-panel/60 p-1.5 shadow-[0_40px_100px_-50px_rgba(0,0,0,0.9)]">
                <img
                  key={activeShot.key}
                  src={`${import.meta.env.BASE_URL}screenshots/${activeShot.file}`}
                  alt={t('showcase.imageAlt', {
                    label: t(`showcase.shots.${activeShot.key}`),
                  })}
                  width={1440}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  className="shot-image block h-auto w-full rounded-[1.15rem] border border-white/5"
                />
              </div>
            </figure>
            <p aria-live="polite" className="mt-4 min-h-12 max-w-2xl text-sm leading-7 text-ink-2">
              {t(`showcase.captions.${activeShot.key}`)}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
