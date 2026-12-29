import { Download, GraduationCap, Languages, ShieldCheck, Sparkles, WifiOff } from 'lucide-react'
import { GitHubMark } from '../components/GitHubMark'
import { APP_VERSION, REPOSITORY_URL } from '../lib/constants'
import { useSiteI18n } from '../lib/i18n'

const HERO_BADGES = [
  { key: 'hero.badges.private', icon: WifiOff },
  { key: 'hero.badges.verify', icon: ShieldCheck },
  { key: 'hero.badges.rtl', icon: Languages },
]

export function Hero() {
  const { t, language } = useSiteI18n()
  const screenshot = language === 'ar' ? 'transfer-ar.png' : 'transfer-light.png'

  return (
    <section
      id="top"
      className="relative scroll-mt-28 overflow-hidden pb-16 pt-14 sm:pb-20 sm:pt-20 lg:pt-24"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.02fr_1.22fr] lg:gap-14 lg:px-10">
        <div className="relative z-10">
          <p className="eyebrow">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t('hero.eyebrow')}
          </p>

          <h1 className="mt-6 text-balance text-[2.65rem] font-semibold leading-[1.06] tracking-[-0.045em] text-ink sm:text-6xl lg:text-[4.15rem]">
            <span className="block">{t('hero.title')}</span>
            <span className="block bg-gradient-to-r from-brand via-[#a7a7ff] to-accent bg-clip-text text-transparent">
              {t('hero.titleAccent')}
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-8 text-ink-2 sm:text-lg">
            {t('hero.body')}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href="#download" className="btn btn-primary h-12 px-6">
              <Download className="size-4" aria-hidden="true" />
              {t('hero.primaryCta')}
            </a>
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary h-12 px-6"
            >
              <GitHubMark className="size-4" />
              {t('hero.secondaryCta')}
            </a>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-3">
            <span className="pill">{t('hero.version', { version: APP_VERSION })}</span>
            <span>{t('hero.platform')}</span>
            <span className="hidden text-white/20 sm:inline">·</span>
            <bdi dir="ltr">{t('hero.license')}</bdi>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-3">
            {HERO_BADGES.map((badge) => {
              const Icon = badge.icon
              return (
                <li key={badge.key} className="flex items-center gap-2 text-xs text-ink-2">
                  <Icon className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
                  {t(badge.key)}
                </li>
              )
            })}
          </ul>

          <div className="mt-6 flex max-w-xl items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-4 py-3">
            <GraduationCap className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-ink">{t('hero.intended.title')}</p>
              <p className="mt-1 text-xs leading-5 text-ink-3">{t('hero.intended.body')}</p>
            </div>
          </div>
        </div>

        <figure className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-10 -z-10 rounded-[3rem] bg-[radial-gradient(55%_55%_at_50%_45%,rgba(109,93,252,0.35),transparent_70%)] blur-2xl"
          />
          <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-1.5 shadow-[0_50px_120px_-40px_rgba(79,70,229,0.65)] backdrop-blur">
            <img
              src={`${import.meta.env.BASE_URL}screenshots/${screenshot}`}
              alt={t('hero.imageAlt')}
              width={1440}
              height={900}
              fetchPriority="high"
              decoding="async"
              className="block h-auto w-full rounded-[1.35rem] border border-white/5"
            />
          </div>
        </figure>
      </div>
    </section>
  )
}
