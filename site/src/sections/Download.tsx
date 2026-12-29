import { Download as DownloadIcon, FileArchive } from 'lucide-react'
import {
  APP_VERSION,
  APPIMAGE_URL,
  CHECKSUMS_URL,
  DEB_URL,
  RELEASES_URL,
  RSYNC_VERSION,
  SIGNATURE_URL,
  SOURCE_URL,
} from '../lib/constants'
import { useSiteI18n } from '../lib/i18n'

export function Download() {
  const { t } = useSiteI18n()
  return (
    <section id="download" className="scroll-mt-28 py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="download-card relative overflow-hidden rounded-[2rem] border border-white/10 px-6 py-12 text-center sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent"
          />
          <div className="flex justify-center">
            <p className="eyebrow">{t('download.eyebrow')}</p>
          </div>
          <h2 className="mx-auto mt-4 max-w-xl text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
            {t('download.title')}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-ink-2">
            {t('download.body', { version: APP_VERSION, rsync: RSYNC_VERSION })}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href={APPIMAGE_URL}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary h-12 px-6"
            >
              <DownloadIcon className="size-4" aria-hidden="true" />
              {t('download.appimage')}
            </a>
            <a
              href={DEB_URL}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary h-12 px-6"
            >
              <FileArchive className="size-4" aria-hidden="true" />
              {t('download.deb')}
            </a>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-ink-3">
            <span>{t('download.appimageHint')}</span>
            <span className="hidden h-3 w-px bg-white/15 sm:inline-block" />
            <span>{t('download.debHint')}</span>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            <a href={RELEASES_URL} target="_blank" rel="noreferrer" className="link text-xs">
              {t('download.all')}
            </a>
            <a href={CHECKSUMS_URL} target="_blank" rel="noreferrer" className="link text-xs">
              {t('download.checksums')}
            </a>
            <a href={SIGNATURE_URL} target="_blank" rel="noreferrer" className="link text-xs">
              {t('download.signature')}
            </a>
            <a href={SOURCE_URL} target="_blank" rel="noreferrer" className="link text-xs">
              {t('download.source')}
            </a>
          </div>

          <p className="mx-auto mt-6 max-w-xl text-xs leading-6 text-ink-3">{t('download.note')}</p>
        </div>
      </div>
    </section>
  )
}
