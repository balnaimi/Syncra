import { Mail } from 'lucide-react'
import {
  APP_VERSION,
  AUTHOR_EMAIL,
  CHANGELOG_URL,
  CONTRIBUTING_URL,
  ISSUES_URL,
  LICENSE_ID,
  LICENSE_URL,
  NOTICES_URL,
  PRIVACY_URL,
  RELEASES_URL,
  REPOSITORY_URL,
  SECURITY_URL,
} from '../lib/constants'
import { useSiteI18n } from '../lib/i18n'
import { Brand } from './Brand'
import { LanguageToggle } from './LanguageToggle'

interface FooterLink {
  href: string
  key: string
}

const PRODUCT_LINKS: FooterLink[] = [
  { href: '#download', key: 'footer.download' },
  { href: RELEASES_URL, key: 'footer.releases' },
  { href: CHANGELOG_URL, key: 'footer.changelog' },
  { href: REPOSITORY_URL, key: 'footer.source' },
]

const COMMUNITY_LINKS: FooterLink[] = [
  { href: ISSUES_URL, key: 'footer.issues' },
  { href: CONTRIBUTING_URL, key: 'footer.contributing' },
  { href: REPOSITORY_URL, key: 'nav.github' },
]

const LEGAL_LINKS: FooterLink[] = [
  { href: LICENSE_URL, key: 'footer.license' },
  { href: PRIVACY_URL, key: 'footer.privacy' },
  { href: SECURITY_URL, key: 'footer.security' },
  { href: NOTICES_URL, key: 'footer.notices' },
]

function FooterColumn({ title, links }: { title: string; links: FooterLink[] }) {
  const { t } = useSiteI18n()
  return (
    <div>
      <h3 className="footer-heading">{title}</h3>
      <ul className="mt-4 space-y-3">
        {links.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              {...(link.href.startsWith('#') ? {} : { target: '_blank', rel: 'noreferrer' })}
              className="footer-link"
            >
              {t(link.key)}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Footer() {
  const { t } = useSiteI18n()
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-white/5 bg-black/15">
      <div className="mx-auto max-w-7xl px-5 pb-8 pt-14 sm:px-8 lg:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Brand />
            <p className="mt-5 text-xs leading-6 text-ink-3">
              {t('footer.built', { license: LICENSE_ID })}
            </p>
            <a
              href={`mailto:${AUTHOR_EMAIL}`}
              aria-label={`${t('footer.email')}: ${AUTHOR_EMAIL}`}
              className="mt-4 inline-flex items-center gap-2 text-xs text-ink-3 transition-colors hover:text-ink"
            >
              <Mail className="size-3.5 shrink-0" aria-hidden="true" />
              <bdi dir="ltr">{AUTHOR_EMAIL}</bdi>
            </a>
            <div className="mt-6">
              <LanguageToggle />
            </div>
          </div>

          <FooterColumn title={t('footer.product')} links={PRODUCT_LINKS} />
          <FooterColumn title={t('footer.community')} links={COMMUNITY_LINKS} />
          <FooterColumn title={t('footer.legal')} links={LEGAL_LINKS} />
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/5 pt-6 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.copyright', { year })}</p>
          <p>{t('footer.version', { version: APP_VERSION })}</p>
        </div>
      </div>
    </footer>
  )
}
