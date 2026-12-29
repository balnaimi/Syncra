import { PageHeader } from '@renderer/components/layout/PageHeader'
import { EngineAlert } from '@renderer/components/transfer/EngineAlert'
import { PathField } from '@renderer/components/transfer/PathField'
import { Button, IconButton } from '@renderer/components/ui/Button'
import { Tooltip } from '@renderer/components/ui/Tooltip'
import { cn } from '@renderer/lib/cn'
import {
  createSimpleTransferRequest,
  getRequestIssue,
  isRequestComplete,
  type SimpleTransferAction,
} from '@renderer/lib/transfer'
import { useAppStore } from '@renderer/stores/app'
import { useDraftStore } from '@renderer/stores/draft'
import { useLauncherStore } from '@renderer/stores/launcher'
import { AlertTriangle, ArrowUpDown, Copy, Play, RefreshCw, SlidersHorizontal } from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

export function SimpleTransferView() {
  const { t } = useTranslation()
  const appInfo = useAppStore((state) => state.appInfo)
  const setUiMode = useAppStore((state) => state.setUiMode)
  const request = useDraftStore((state) => state.request)
  const setRequest = useDraftStore((state) => state.setRequest)
  const simpleAction = useDraftStore((state) => state.simpleAction)
  const setSimpleAction = useDraftStore((state) => state.setSimpleAction)
  const launch = useLauncherStore((state) => state.launch)

  const simpleRequest = useMemo(
    () => createSimpleTransferRequest(request.source, request.destination, simpleAction),
    [request.source, request.destination, simpleAction],
  )
  const complete = isRequestComplete(simpleRequest)
  const issue = appInfo && complete ? getRequestIssue(simpleRequest, appInfo) : null
  const engineReady = appInfo ? appInfo.engine.available && appInfo.engine.supported : false
  const canStart = complete && !issue && engineReady

  const handleStart = useCallback(() => {
    if (!canStart) return
    launch({ request: simpleRequest, label: null })
  }, [canStart, launch, simpleRequest])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!(event.metaKey || event.ctrlKey) || event.key !== 'Enter') return
      if (document.querySelector('[role="dialog"]')) return
      event.preventDefault()
      handleStart()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleStart])

  if (!appInfo) return null

  const actions: Array<{
    action: SimpleTransferAction
    icon: ReactNode
    title: string
    body: string
  }> = [
    {
      action: 'copy',
      icon: <Copy className="size-4" aria-hidden="true" />,
      title: t('transfer.simple.actions.copy.title'),
      body: t('transfer.simple.actions.copy.body'),
    },
    {
      action: 'sync',
      icon: <RefreshCw className="size-4" aria-hidden="true" />,
      title: t('transfer.simple.actions.sync.title'),
      body: t('transfer.simple.actions.sync.body'),
    },
  ]

  const sourceChange = (source: string): void => setRequest((current) => ({ ...current, source }))
  const destinationChange = (destination: string): void =>
    setRequest((current) => ({ ...current, destination }))

  return (
    <div className="page-enter mx-auto max-w-3xl">
      <PageHeader
        eyebrow={t('transfer.eyebrow')}
        title={t('transfer.title')}
        subtitle={t('transfer.subtitle')}
        actions={
          <Button
            variant="primary"
            icon={<Play className="size-4" />}
            disabled={!canStart}
            onClick={handleStart}
          >
            {t('transfer.start')}
          </Button>
        }
      />

      <EngineAlert engine={appInfo.engine} />

      <div className="space-y-4">
        <section className="panel p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold tracking-tight text-ink">{t('transfer.paths')}</h2>
            <p className="mt-1 text-xs leading-5 text-ink-3">{t('transfer.simple.pathsHint')}</p>
          </div>

          <PathField kind="source" value={request.source} onChange={sourceChange} />
          <div className="flex justify-center py-2">
            <Tooltip content={t('transfer.swap')}>
              <IconButton
                label={t('transfer.swap')}
                variant="secondary"
                size="sm"
                onClick={() =>
                  setRequest((current) => ({
                    ...current,
                    source: current.destination,
                    destination: current.source,
                  }))
                }
                className="rounded-full"
              >
                <ArrowUpDown className="size-4" />
              </IconButton>
            </Tooltip>
          </div>
          <PathField kind="destination" value={request.destination} onChange={destinationChange} />
        </section>

        {issue && (
          <div className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger/10 p-4 text-sm text-danger">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="leading-6">{t(`errors.${issue.code}`)}</p>
          </div>
        )}

        <section className="panel p-5 sm:p-6">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-ink">
              {t('transfer.simple.actionTitle')}
            </h2>
            <p className="mt-1 text-xs leading-5 text-ink-3">{t('transfer.simple.actionHint')}</p>
          </div>

          <fieldset className="m-0 mt-4 grid min-w-0 gap-3 p-0 sm:grid-cols-2">
            <legend className="sr-only">{t('transfer.simple.actionTitle')}</legend>
            {actions.map((item) => {
              const selected = simpleAction === item.action
              return (
                <button
                  key={item.action}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSimpleAction(item.action)}
                  className={cn(
                    'group flex items-start gap-3 rounded-2xl border p-4 text-start transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                    selected
                      ? 'border-brand/40 bg-brand-soft'
                      : 'border-line bg-surface-2/60 hover:border-line-strong hover:bg-surface-2',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-xl border transition-colors',
                      selected
                        ? 'border-brand/20 bg-brand/10 text-brand'
                        : 'border-line bg-surface text-ink-2 group-hover:text-ink',
                    )}
                  >
                    {item.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">{item.title}</span>
                    <span className="mt-1 block text-xs leading-5 text-ink-2">{item.body}</span>
                  </span>
                </button>
              )
            })}
          </fieldset>

          {simpleAction === 'sync' && (
            <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {t('transfer.simple.syncWarning')}
            </p>
          )}
        </section>

        <div className="panel flex flex-col-reverse gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-ink-3">{t('transfer.simple.advancedHint')}</p>
          <Button
            variant="secondary"
            icon={<SlidersHorizontal className="size-4" />}
            onClick={() => void setUiMode('advanced')}
          >
            {t('transfer.simple.switchAdvanced')}
          </Button>
        </div>
      </div>
    </div>
  )
}
