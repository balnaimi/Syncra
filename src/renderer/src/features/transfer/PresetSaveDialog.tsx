import { SummaryChips } from '@renderer/components/transfer/SummaryChips'
import { Button } from '@renderer/components/ui/Button'
import { Dialog } from '@renderer/components/ui/Dialog'
import { messageForApiError } from '@renderer/lib/errors'
import { usePresetsStore } from '@renderer/stores/presets'
import { useToastStore } from '@renderer/stores/toast'
import type { TransferRequest } from '@shared/types'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

interface PresetSaveDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  request: TransferRequest
}

export function PresetSaveDialog({ open, onOpenChange, request }: PresetSaveDialogProps) {
  const { t } = useTranslation()
  const presets = usePresetsStore((state) => state.presets)
  const savePreset = usePresetsStore((state) => state.save)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const trimmed = name.trim()
  const exists = useMemo(
    () => presets.some((preset) => preset.name.toLowerCase() === trimmed.toLowerCase()),
    [presets, trimmed],
  )
  const canSave = trimmed.length > 0 && !saving

  const save = async (): Promise<void> => {
    if (!canSave) return
    setSaving(true)
    setError(null)
    try {
      const result = await savePreset(trimmed, request)
      useToastStore.getState().add({
        variant: 'success',
        title: t(result.updated ? 'presetDialog.updated' : 'presetDialog.saved'),
      })
      onOpenChange(false)
    } catch (saveError) {
      setError(messageForApiError(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('presetDialog.title')}
      description={t('presetDialog.subtitle')}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            onClick={() => void save()}
            loading={saving}
            disabled={!canSave}
          >
            {exists ? t('presetDialog.update') : t('presetDialog.save')}
          </Button>
        </>
      }
    >
      <div>
        <label htmlFor="preset-name" className="mb-2 block text-xs font-semibold text-ink-2">
          {t('presetDialog.name')}
        </label>
        <input
          id="preset-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('presetDialog.placeholder')}
          className="input h-11"
          maxLength={80}
          autoFocus
        />
        {exists && (
          <p className="mt-2 text-xs leading-5 text-warning">{t('presetDialog.exists')}</p>
        )}
        {error && <p className="mt-2 text-xs leading-5 text-danger">{error}</p>}

        <div className="mt-4 rounded-2xl border border-line bg-surface-2/60 p-3">
          <SummaryChips request={request} />
          <div className="mt-3 space-y-1">
            <p
              dir="ltr"
              className="truncate font-mono text-[11px] text-ink-2"
              title={request.source}
            >
              {request.source}
            </p>
            <p
              dir="ltr"
              className="truncate font-mono text-[11px] text-ink-3"
              title={request.destination}
            >
              {request.destination}
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
