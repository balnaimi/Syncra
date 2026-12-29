import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { REPOSITORY_URL } from '../lib/constants'
import { useSiteI18n } from '../lib/i18n'
import { Brand } from './Brand'
import { GitHubMark } from './GitHubMark'
import { LanguageToggle } from './LanguageToggle'

const NAV_LINKS = [
  { href: '#features', key: 'nav.features' },
  { href: '#screenshots', key: 'nav.screenshots' },
  { href: '#faq', key: 'nav.faq' },
]

export function Header() {
  const { t } = useSiteI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const header = headerRef.current
    if (!header) return
    const onClick = (event: Event): void => {
      if (event.target instanceof Element && event.target.closest('a')) setMenuOpen(false)
    }
    header.addEventListener('click', onClick)
    return () => header.removeEventListener('click', onClick)
  }, [menuOpen])

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-white/5 bg-canvas/80 backdrop-blur-xl"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-5 sm:px-8 lg:h-20 lg:px-10">
        <a href="#top" aria-label={t('nav.home')} className="rounded-2xl">
          <Brand compact />
        </a>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-[13px] font-medium text-ink-2 transition-colors hover:text-ink"
            >
              {t(link.key)}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
            aria-label={t('nav.github')}
            className="icon-button hidden sm:inline-flex"
          >
            <GitHubMark className="size-4" />
          </a>
          <a
            href="#download"
            className="btn btn-primary hidden h-9 px-4 py-0 text-[13px] md:inline-flex"
          >
            {t('nav.download')}
          </a>
          <LanguageToggle />
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? t('nav.close') : t('nav.menu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="icon-button lg:hidden"
          >
            {menuOpen ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Menu className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-menu"
          className="border-t border-white/5 bg-canvas/95 px-5 pb-6 pt-3 backdrop-blur-xl lg:hidden"
        >
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-xl px-3 py-3 text-sm font-medium text-ink-2 transition-colors hover:bg-white/[0.04] hover:text-ink"
              >
                {t(link.key)}
              </a>
            ))}
            <a href="#download" className="btn btn-primary mt-3">
              {t('nav.download')}
            </a>
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary mt-1"
            >
              <GitHubMark className="size-4" />
              {t('nav.github')}
            </a>
          </nav>
        </div>
      )}
    </header>
  )
}
