import { PageHeader } from '@renderer/components/layout/PageHeader'
import { Button } from '@renderer/components/ui/Button'
import { ConfirmDialog } from '@renderer/components/ui/ConfirmDialog'
import { Switch } from '@renderer/components/ui/Switch'
import { api } from '@renderer/lib/api'
import { cn } from '@renderer/lib/cn'
import { messageForApiError } from '@renderer/lib/errors'
import { formatDateTime, plainTextExcerpt } from '@renderer/lib/format'
import { useAppStore } from '@renderer/stores/app'
import { useToastStore } from '@renderer/stores/toast'
import { CLOSE_BEHAVIORS, LANGUAGES, THEMES } from '@shared/types'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FolderOpen,
  LogOut,
  Mail,
  Monitor,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'

function SettingsSection({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <section className="panel p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-sm font-semibold tracking-tight text-ink">{title}</h2>
        {hint && <p className="mt-1 text-xs leading-5 text-ink-3">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
      <span className="text-xs font-medium text-ink-3">{label}</span>
      <div className="min-w-0 text-end text-xs text-ink-2">{children}</div>
    </div>
  )
}

export function SettingsView() {
  const { t, i18n } = useTranslation()
  const settings = useAppStore((state) => state.settings)
  const appInfo = useAppStore((state) => state.appInfo)
  const autoStart = useAppStore((state) => state.autoStart)
  const updateCheck = useAppStore((state) => state.updateCheck)
  const checkingUpdates = useAppStore((state) => state.checkingUpdates)
  const updateInstall = useAppStore((state) => state.updateInstall)
  const setLanguage = useAppStore((state) => state.setLanguage)
  const setTheme = useAppStore((state) => state.setTheme)
  const checkUpdates = useAppStore((state) => state.checkUpdates)
  const installUpdate = useAppStore((state) => state.installUpdate)
  const refreshEngine = useAppStore((state) => state.refreshEngine)
  const setAutoStart = useAppStore((state) => state.setAutoStart)
  const setCloseBehavior = useAppStore((state) => state.setCloseBehavior)
  const setNotifications = useAppStore((state) => state.setNotifications)
  const setAutoUpdate = useAppStore((state) => state.setAutoUpdate)
  const [quitOpen, setQuitOpen] = useState(false)

  const showError = (title: string, error: unknown): void => {
    useToastStore.getState().add({
      variant: 'error',
      title,
      description: messageForApiError(error),
    })
  }

  const openLink = async (url: string): Promise<void> => {
    try {
      await api.app.openExternal(url)
    } catch (error) {
      showError(t('toast.actionFailed'), error)
    }
  }

  const openDataFolder = async (): Promise<void> => {
    try {
      await api.app.openDataFolder()
      useToastStore.getState().add({
        variant: 'success',
        title: t('settings.dataFolderOpened'),
      })
    } catch (error) {
      showError(t('settings.dataFolderFailed'), error)
    }
  }

  const quit = async (): Promise<void> => {
    try {
      await api.app.quit()
    } catch (error) {
      showError(t('toast.actionFailed'), error)
    }
  }

  if (!settings || !appInfo) return null

  const engine = appInfo.engine
  const engineStatus = !engine.available
    ? t('settings.engineMissing')
    : engine.supported
      ? t('settings.engineReady', { version: engine.version ?? '—' })
      : t('transfer.engine.oldTitle')

  const updateInfo = updateCheck?.status === 'available' ? updateCheck.info : null
  const installingUpdate = updateInstall.status === 'installing'
  const updateInstalled = updateInstall.status === 'installed'
  const downloadAsset =
    updateInfo?.assets.find((asset) => /\.AppImage$/i.test(asset.name)) ??
    updateInfo?.assets.find((asset) => /\.deb$/i.test(asset.name)) ??
    updateInfo?.assets[0]
  const downloadUrl = downloadAsset?.url ?? updateInfo?.releaseUrl
  const publishedAt = updateInfo?.publishedAt ? Date.parse(updateInfo.publishedAt) : Number.NaN
  const publishedLabel = Number.isFinite(publishedAt)
    ? formatDateTime(publishedAt, i18n.language)
    : null

  const closeLabel = (behavior: (typeof CLOSE_BEHAVIORS)[number]): string => {
    if (behavior === 'background') return t('settings.closeBackground')
    if (behavior === 'quit') return t('settings.closeQuit')
    return t('settings.closeAsk')
  }

  return (
    <div className="page-enter max-w-4xl">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div className="space-y-4">
        <SettingsSection
          title={t('settings.sections.appearance')}
          hint={t('settings.appearanceHint')}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            {THEMES.map((theme) => {
              const selected = settings.theme === theme
              const Icon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor
              const darkPreview = theme === 'dark'
              return (
                <button
                  key={theme}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => void setTheme(theme)}
                  className={cn(
                    'rounded-2xl border p-3 text-start transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                    selected
                      ? 'border-brand/40 bg-brand-soft'
                      : 'border-line bg-surface-2/60 hover:border-line-strong hover:bg-surface-2',
                  )}
                >
                  <div
                    className={cn(
                      'h-16 overflow-hidden rounded-xl border p-2',
                      theme === 'light'
                        ? 'border-slate-200 bg-[#f5f6fb]'
                        : theme === 'dark'
                          ? 'border-white/10 bg-[#070a13]'
                          : 'border-line bg-[linear-gradient(90deg,#f5f6fb_50%,#070a13_50%)]',
                    )}
                  >
                    <div
                      className={cn(
                        'h-full rounded-lg border p-2',
                        darkPreview ? 'border-white/10 bg-[#0e1424]' : 'border-slate-200 bg-white',
                      )}
                    >
                      <div
                        className={cn(
                          'h-1.5 w-8 rounded-full',
                          darkPreview ? 'bg-[#8c8cff]' : 'bg-[#4f46e5]',
                        )}
                      />
                      <div className="mt-2 h-1 w-12 rounded-full bg-slate-300/50" />
                      <div className="mt-1 h-1 w-9 rounded-full bg-slate-300/30" />
                    </div>
                  </div>
                  <span className="mt-2 flex items-center gap-2 text-xs font-medium text-ink">
                    <Icon className="size-3.5" aria-hidden="true" />
                    {t(`theme.${theme}`)}
                  </span>
                </button>
              )
            })}
          </div>
        </SettingsSection>

        <SettingsSection title={t('settings.sections.language')} hint={t('settings.languageHint')}>
          <div className="grid gap-3 sm:grid-cols-2">
            {LANGUAGES.map((language) => {
              const selected = settings.language === language
              return (
                <button
                  key={language}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => void setLanguage(language)}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border p-4 text-start transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                    selected
                      ? 'border-brand/40 bg-brand-soft'
                      : 'border-line bg-surface-2/60 hover:border-line-strong hover:bg-surface-2',
                  )}
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-sm font-semibold text-ink-2">
                    {language === 'en' ? 'EN' : 'AR'}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">
                      {t(`languages.${language === 'en' ? 'english' : 'arabic'}`)}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-3">
                      {language === 'en' ? 'LTR' : 'RTL'}
                    </span>
                  </span>
                  {selected && <Check className="ms-auto size-4 shrink-0 text-brand" />}
                </button>
              )
            })}
          </div>
        </SettingsSection>

        <SettingsSection title={t('settings.sections.behavior')}>
          <p className="mb-2 text-xs font-semibold text-ink-2">{t('settings.closeBehavior')}</p>
          <div className="space-y-2">
            {CLOSE_BEHAVIORS.map((behavior) => {
              const selected = settings.closeBehavior === behavior
              return (
                <button
                  key={behavior}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => void setCloseBehavior(behavior)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-2xl border p-3.5 text-start transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                    selected
                      ? 'border-brand/40 bg-brand-soft'
                      : 'border-line bg-surface-2/60 hover:border-line-strong hover:bg-surface-2',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-4 shrink-0 items-center justify-center rounded-full border',
                      selected ? 'border-brand bg-brand' : 'border-line-strong',
                    )}
                  >
                    {selected && <span className="size-1.5 rounded-full bg-brand-foreground" />}
                  </span>
                  <span className="text-sm font-medium text-ink">{closeLabel(behavior)}</span>
                </button>
              )
            })}
          </div>
          <p className="mt-3 text-xs leading-5 text-ink-3">{t('settings.closeHint')}</p>
        </SettingsSection>

        <SettingsSection title={t('settings.sections.notifications')}>
          <div className="flex items-start justify-between gap-4 rounded-2xl border border-line bg-surface-2/60 p-4">
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.notifications')}</p>
              <p className="mt-1 text-xs leading-5 text-ink-3">{t('settings.notificationsHint')}</p>
            </div>
            <Switch
              checked={settings.notifications}
              onCheckedChange={(checked) => void setNotifications(checked)}
              label={t('settings.notifications')}
            />
          </div>
        </SettingsSection>

        <SettingsSection title={t('settings.sections.startup')}>
          <div
            className={cn(
              'flex items-start justify-between gap-4 rounded-2xl border border-line bg-surface-2/60 p-4',
              !appInfo.autoStartSupported && 'opacity-70',
            )}
          >
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.autoStart')}</p>
              <p className="mt-1 text-xs leading-5 text-ink-3">{t('settings.autoStartHint')}</p>
              {!appInfo.autoStartSupported && (
                <p className="mt-1 text-xs leading-5 text-warning">
                  {t('settings.autoStartUnsupported')}
                </p>
              )}
            </div>
            <Switch
              checked={autoStart}
              onCheckedChange={(checked) => void setAutoStart(checked)}
              disabled={!appInfo.autoStartSupported}
              label={t('settings.autoStart')}
            />
          </div>
        </SettingsSection>

        <SettingsSection title={t('settings.sections.engine')} hint={t('settings.engineHint')}>
          <div className="rounded-2xl border border-line bg-surface-2/60 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-ink-2">
                  <Cpu className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-ink">
                    <span
                      className={cn(
                        'size-2 shrink-0 rounded-full',
                        engine.available
                          ? engine.supported
                            ? 'bg-success'
                            : 'bg-warning'
                          : 'bg-danger',
                      )}
                    />
                    {engineStatus}
                  </p>
                  <p className="mt-1 text-xs text-ink-3">
                    {engine.source
                      ? `${t('settings.engineSource')}: ${t(`settings.engineSources.${engine.source}`)}`
                      : t('settings.engineMissingHint')}
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<RefreshCw className="size-3.5" />}
                onClick={() => void refreshEngine()}
              >
                {t('settings.engineRefresh')}
              </Button>
            </div>
            {engine.path && (
              <p
                dir="ltr"
                className="mt-3 truncate font-mono text-[11px] text-ink-3"
                title={engine.path}
              >
                {engine.path}
              </p>
            )}
          </div>
        </SettingsSection>

        <SettingsSection title={t('settings.sections.updates')} hint={t('settings.updatesHint')}>
          <div
            className={cn(
              'flex items-start justify-between gap-4 rounded-2xl border border-line bg-surface-2/60 p-4',
              !appInfo.updateSupported && 'opacity-70',
            )}
          >
            <div>
              <p className="text-sm font-medium text-ink">{t('settings.autoUpdate')}</p>
              <p className="mt-1 text-xs leading-5 text-ink-3">{t('settings.autoUpdateHint')}</p>
              {!appInfo.updateSupported && (
                <p className="mt-1 text-xs leading-5 text-warning">
                  {t('settings.autoUpdateUnsupported')}
                </p>
              )}
            </div>
            <Switch
              checked={settings.autoUpdate}
              onCheckedChange={(checked) => void setAutoUpdate(checked)}
              disabled={!appInfo.updateSupported || installingUpdate}
              label={t('settings.autoUpdate')}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="mt-4 text-xs text-ink-3">
              {t('update.current', { version: appInfo.version })}
            </p>
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw className="size-3.5" />}
              onClick={() => void checkUpdates(false)}
              loading={checkingUpdates}
              disabled={checkingUpdates || installingUpdate}
            >
              {checkingUpdates ? t('update.checking') : t('update.check')}
            </Button>
          </div>

          {updateInstalled && updateInstall.version && (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-success/25 bg-success/10 p-4 text-sm text-success">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">
                  {t('update.installedTitle', { version: updateInstall.version })}
                </p>
                <p className="mt-1 text-xs leading-5 text-ink-2">{t('update.installedBody')}</p>
              </div>
            </div>
          )}

          {installingUpdate && (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-brand/25 bg-brand-soft/50 p-4 text-sm text-ink">
              <RefreshCw
                className="mt-0.5 size-4 shrink-0 animate-spin text-brand"
                aria-hidden="true"
              />
              <p className="font-medium">{t('update.installing')}</p>
            </div>
          )}

          {updateCheck?.status === 'available' &&
            updateInfo &&
            !updateInstalled &&
            !installingUpdate && (
              <div className="mt-4 rounded-2xl border border-brand/25 bg-brand-soft/50 p-4">
                <div className="flex items-start gap-3">
                  <Download className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">
                      {t('update.availableTitle', { version: updateInfo.latestVersion })}
                    </p>
                    <p className="mt-1 text-xs text-ink-2">{updateInfo.title}</p>
                    {publishedLabel && (
                      <p className="mt-1 text-[11px] text-ink-3">
                        {t('update.published', { date: publishedLabel })}
                      </p>
                    )}
                    {updateInfo.notes && (
                      <div className="mt-3 rounded-xl border border-line bg-surface/70 p-3">
                        <p className="text-[11px] font-semibold text-ink-2">{t('update.notes')}</p>
                        <p className="mt-1 max-h-40 overflow-auto whitespace-pre-line text-xs leading-5 text-ink-3">
                          {plainTextExcerpt(updateInfo.notes, 800)}
                        </p>
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {appInfo.updateSupported ? (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={<Download className="size-3.5" />}
                          onClick={() => void installUpdate()}
                        >
                          {t('update.install')}
                        </Button>
                      ) : (
                        downloadUrl && (
                          <Button
                            variant="primary"
                            size="sm"
                            icon={<Download className="size-3.5" />}
                            onClick={() => void openLink(downloadUrl)}
                          >
                            {t('update.download')}
                          </Button>
                        )
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<ExternalLink className="size-3.5" />}
                        onClick={() => void openLink(updateInfo.releaseUrl)}
                      >
                        {t('update.viewRelease')}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

          {updateInstall.status === 'error' && (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/10 p-4 text-sm text-danger">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>
                <p>{t('update.installFailed')}</p>
                {updateInstall.error && (
                  <p className="mt-1 whitespace-pre-line break-words text-xs leading-5 text-ink-2">
                    {updateInstall.error}
                  </p>
                )}
              </div>
            </div>
          )}

          {updateCheck?.status === 'up-to-date' && !updateInstalled && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-success/25 bg-success/10 p-4 text-sm text-success">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              {t('update.upToDate')}
            </div>
          )}

          {updateCheck?.status === 'error' && (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/10 p-4 text-sm text-danger">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>
                <p>{t('update.error')}</p>
                {updateCheck.error && (
                  <p className="mt-1 whitespace-pre-line break-words text-xs leading-5 text-ink-2">
                    {updateCheck.error}
                  </p>
                )}
              </div>
            </div>
          )}
        </SettingsSection>

        <SettingsSection title={t('settings.sections.about')} hint={t('settings.aboutHint')}>
          <div className="divide-y divide-line rounded-2xl border border-line bg-surface-2/60">
            <InfoRow label={t('settings.version')}>
              <span dir="ltr" className="font-medium">
                v{appInfo.version}
              </span>
            </InfoRow>
            <InfoRow label={t('settings.license')}>
              <span dir="ltr" className="font-medium">
                {appInfo.license}
              </span>
            </InfoRow>
            <InfoRow label={t('settings.website')}>
              <button
                type="button"
                onClick={() => void openLink(appInfo.websiteUrl)}
                dir="ltr"
                className="inline-flex max-w-full items-center gap-1 break-all text-start text-xs font-medium text-brand hover:underline"
              >
                {appInfo.websiteUrl}
                <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
              </button>
            </InfoRow>
            <InfoRow label={t('settings.repository')}>
              <button
                type="button"
                onClick={() => void openLink(appInfo.repositoryUrl)}
                dir="ltr"
                className="inline-flex max-w-full items-center gap-1 break-all text-start text-xs font-medium text-brand hover:underline"
              >
                {appInfo.repositoryUrl}
                <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
              </button>
            </InfoRow>
            <InfoRow label={t('settings.contact')}>
              <span dir="ltr" className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                <Mail className="size-3" aria-hidden="true" />
                {appInfo.authorEmail}
              </span>
            </InfoRow>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<FolderOpen className="size-3.5" />}
              onClick={() => void openDataFolder()}
            >
              {t('settings.dataFolder')}
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={<LogOut className="size-3.5" />}
              onClick={() => setQuitOpen(true)}
            >
              {t('settings.quit')}
            </Button>
          </div>

          <p className="mt-4 text-xs leading-5 text-ink-3">{t('settings.privacy')}</p>
          <p className="mt-2 text-[11px] text-ink-3">{t('settings.builtWith')}</p>
        </SettingsSection>
      </div>

      <ConfirmDialog
        open={quitOpen}
        onOpenChange={setQuitOpen}
        title={t('settings.quitTitle')}
        description={t('settings.quitBody')}
        confirmLabel={t('settings.quit')}
        variant="danger"
        onConfirm={quit}
      />
    </div>
  )
}
