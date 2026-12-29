import { IconButton } from '@renderer/components/ui/Button'
import { ModeIcon } from '@renderer/components/ui/StatusBadge'
import { Switch } from '@renderer/components/ui/Switch'
import { Tooltip } from '@renderer/components/ui/Tooltip'
import { cn } from '@renderer/lib/cn'
import type { RequestUpdate } from '@renderer/stores/draft'
import { isVerifySupported } from '@shared/transfers'
import type { TransferOptions, TransferRequest } from '@shared/types'
import { CONFLICT_POLICIES, TRANSFER_MODES } from '@shared/types'
import { ArrowUpDown, ChevronDown, Info } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PathField } from './PathField'

type BooleanOptionKey = 'checksum' | 'verifyAfter' | 'dryRun' | 'followSymlinks' | 'compress'

interface TransferFieldsProps {
  value: TransferRequest
  onChange: (update: RequestUpdate) => void
}

export function TransferFields({ value, onChange }: TransferFieldsProps) {
  const { t } = useTranslation()
  const idPrefix = useId()
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [excludeText, setExcludeText] = useState(value.options.excludePatterns.join('\n'))

  const verifyAllowed = isVerifySupported(value.options)

  const updateOptions = (patch: Partial<TransferOptions>): void => {
    onChange((current) => {
      const nextOptions = { ...current.options, ...patch }
      if (!isVerifySupported(nextOptions)) nextOptions.verifyAfter = false
      return { ...current, options: nextOptions }
    })
  }

  useEffect(() => {
    if (value.options.verifyAfter && !isVerifySupported(value.options)) {
      onChange((current) => ({
        ...current,
        options: { ...current.options, verifyAfter: false },
      }))
    }
  }, [value, onChange])

  useEffect(() => {
    const expected = value.options.excludePatterns.join('\n')
    const current = excludeText
      .split(/\r?\n/)
      .map((pattern) => pattern.trim())
      .filter(Boolean)
      .join('\n')
    if (expected !== current) setExcludeText(expected)
  }, [value.options.excludePatterns, excludeText])

  const sourceChange = (source: string): void => onChange((current) => ({ ...current, source }))
  const destinationChange = (destination: string): void =>
    onChange((current) => ({ ...current, destination }))
  const swap = (): void =>
    onChange((current) => ({
      ...current,
      source: current.destination,
      destination: current.source,
    }))

  const optionRows: Array<{ key: BooleanOptionKey; disabled: boolean }> = [
    { key: 'checksum', disabled: false },
    { key: 'verifyAfter', disabled: !verifyAllowed },
    { key: 'dryRun', disabled: false },
    { key: 'followSymlinks', disabled: false },
    { key: 'compress', disabled: false },
  ]

  const excludeId = `${idPrefix}-exclude`
  const bandwidthId = `${idPrefix}-bandwidth`
  const sshId = `${idPrefix}-ssh`

  return (
    <div className="space-y-4">
      <section className="panel p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-sm font-semibold tracking-tight text-ink">{t('transfer.paths')}</h2>
          <p className="mt-1 text-xs leading-5 text-ink-3">{t('transfer.pathsHint')}</p>
        </div>

        <PathField kind="source" value={value.source} onChange={sourceChange} />

        <div className="flex justify-center py-2">
          <Tooltip content={t('transfer.swap')}>
            <IconButton
              label={t('transfer.swap')}
              variant="secondary"
              size="sm"
              onClick={swap}
              className="rounded-full"
            >
              <ArrowUpDown className="size-4" />
            </IconButton>
          </Tooltip>
        </div>

        <PathField kind="destination" value={value.destination} onChange={destinationChange} />
      </section>

      <section className="panel p-5 sm:p-6">
        <div className="space-y-8">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-ink">{t('transfer.mode')}</h2>
            <p className="mt-1 text-xs leading-5 text-ink-3">{t('transfer.modeHint')}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {TRANSFER_MODES.map((mode) => {
                const selected = value.options.mode === mode
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updateOptions({ mode })}
                    className={cn(
                      'group flex flex-col gap-2 rounded-2xl border p-3.5 text-start transition-[border-color,background-color,box-shadow] duration-150',
                      selected
                        ? 'border-brand/40 bg-brand-soft shadow-[0_10px_30px_-20px_var(--brand)]'
                        : 'border-line bg-surface-2/60 hover:border-line-strong hover:bg-surface-2',
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          'flex size-8 shrink-0 items-center justify-center rounded-xl border transition-colors',
                          selected
                            ? 'border-brand/20 bg-brand/10 text-brand'
                            : 'border-line bg-surface text-ink-2 group-hover:text-ink',
                        )}
                      >
                        <ModeIcon mode={mode} size={16} />
                      </span>
                      <span className="text-sm font-semibold text-ink">
                        {t(`transfer.modes.${mode}`)}
                      </span>
                    </span>
                    <span className="text-xs leading-5 text-ink-2">
                      {t(`transfer.modeHints.${mode}`)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold tracking-tight text-ink">
              {t('transfer.conflict')}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {CONFLICT_POLICIES.map((conflict) => {
                const selected = value.options.conflict === conflict
                return (
                  <Tooltip key={conflict} content={t(`transfer.conflictHints.${conflict}`)}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => updateOptions({ conflict })}
                      className={cn(
                        'rounded-xl border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
                        selected
                          ? 'border-brand/35 bg-brand-soft text-brand'
                          : 'border-line bg-surface-2 text-ink-2 hover:bg-surface-3 hover:text-ink',
                      )}
                    >
                      {t(`transfer.conflicts.${conflict}`)}
                    </button>
                  </Tooltip>
                )
              })}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold tracking-tight text-ink">
              {t('transfer.optionsTitle')}
            </h2>
            <p className="mt-1 text-xs leading-5 text-ink-3">{t('transfer.optionsHint')}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {optionRows.map(({ key, disabled }) => (
                <div
                  key={key}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-line bg-surface-2/60 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">{t(`transfer.options.${key}`)}</p>
                    <p className="mt-1 text-xs leading-5 text-ink-3">
                      {t(`transfer.optionHints.${key}`)}
                    </p>
                  </div>
                  <Switch
                    checked={value.options[key]}
                    onCheckedChange={(checked) =>
                      updateOptions({ [key]: checked } as Partial<TransferOptions>)
                    }
                    disabled={disabled}
                    label={t(`transfer.options.${key}`)}
                  />
                </div>
              ))}
            </div>
            {!verifyAllowed && (
              <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-ink-3">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {t('transfer.verifyUnavailable')}
              </p>
            )}
          </div>

          <div className="border-t border-line pt-6">
            <button
              type="button"
              aria-expanded={advancedOpen}
              onClick={() => setAdvancedOpen((open) => !open)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-start transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <span className="text-sm font-semibold text-ink">{t('transfer.advanced')}</span>
              <ChevronDown
                className={cn(
                  'size-4 text-ink-3 transition-transform duration-200',
                  advancedOpen && 'rotate-180',
                )}
                aria-hidden="true"
              />
            </button>

            {advancedOpen && (
              <div className="mt-4 grid gap-4">
                <div>
                  <label
                    htmlFor={excludeId}
                    className="mb-2 block text-xs font-semibold text-ink-2"
                  >
                    {t('transfer.exclude')}
                  </label>
                  <textarea
                    id={excludeId}
                    dir="ltr"
                    rows={4}
                    value={excludeText}
                    onChange={(event) => {
                      const text = event.target.value
                      setExcludeText(text)
                      updateOptions({
                        excludePatterns: text
                          .split(/\r?\n/)
                          .map((pattern) => pattern.trim())
                          .filter(Boolean),
                      })
                    }}
                    placeholder={t('transfer.excludePlaceholder')}
                    spellCheck={false}
                    className="input min-h-[104px] resize-y font-mono text-[13px] leading-6"
                  />
                  <p className="mt-2 text-xs leading-5 text-ink-3">{t('transfer.excludeHint')}</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={bandwidthId}
                      className="mb-2 block text-xs font-semibold text-ink-2"
                    >
                      {t('transfer.bandwidth')}
                    </label>
                    <div className="flex h-11 items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 focus-within:border-brand/50 focus-within:ring-2 focus-within:ring-brand/15">
                      <input
                        id={bandwidthId}
                        type="number"
                        min={1}
                        step={1}
                        inputMode="numeric"
                        value={value.options.bandwidthLimitKbps ?? ''}
                        onChange={(event) => {
                          const raw = event.target.value
                          if (raw === '') {
                            updateOptions({ bandwidthLimitKbps: null })
                            return
                          }
                          const parsed = Number(raw)
                          updateOptions({
                            bandwidthLimitKbps: Number.isFinite(parsed) ? Math.trunc(parsed) : null,
                          })
                        }}
                        placeholder={t('transfer.bandwidthPlaceholder')}
                        className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
                      />
                      <span className="shrink-0 text-xs font-medium text-ink-3">
                        {t('transfer.bandwidthUnit')}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-ink-3">
                      {t('transfer.bandwidthHint')}
                    </p>
                  </div>

                  <div>
                    <label htmlFor={sshId} className="mb-2 block text-xs font-semibold text-ink-2">
                      {t('transfer.ssh')}
                    </label>
                    <input
                      id={sshId}
                      type="text"
                      dir="ltr"
                      value={value.options.sshCommand ?? ''}
                      onChange={(event) =>
                        updateOptions({ sshCommand: event.target.value || null })
                      }
                      placeholder={t('transfer.sshPlaceholder')}
                      spellCheck={false}
                      className="input h-11 font-mono text-[13px]"
                    />
                    <p className="mt-2 text-xs leading-5 text-ink-3">{t('transfer.sshHint')}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
