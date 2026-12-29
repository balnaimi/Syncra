import { Badge } from '@renderer/components/ui/Badge'
import { IconButton } from '@renderer/components/ui/Button'
import { Tooltip } from '@renderer/components/ui/Tooltip'
import { api } from '@renderer/lib/api'
import { cn } from '@renderer/lib/cn'
import { messageForApiError } from '@renderer/lib/errors'
import { useToastStore } from '@renderer/stores/toast'
import { isRemotePath } from '@shared/paths'
import { File, FolderOpen, Globe2 } from 'lucide-react'
import { type DragEvent, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

interface PathFieldProps {
  kind: 'source' | 'destination'
  value: string
  onChange: (value: string) => void
}

export function PathField({ kind, value, onChange }: PathFieldProps) {
  const { t } = useTranslation()
  const inputId = useId()
  const hintId = useId()
  const [dragging, setDragging] = useState(false)
  const remote = isRemotePath(value)

  const showError = (error: unknown): void => {
    useToastStore.getState().add({
      variant: 'error',
      title: t('toast.actionFailed'),
      description: messageForApiError(error),
    })
  }

  const browse = async (selection: 'file' | 'directory'): Promise<void> => {
    try {
      const selected = await api.dialog.selectPath(selection)
      if (selected) onChange(selected)
    } catch (error) {
      showError(error)
    }
  }

  const onDragOver = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setDragging(true)
  }

  const onDragLeave = (event: DragEvent<HTMLDivElement>): void => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
    setDragging(false)
  }

  const onDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files[0]
    if (!file) return
    try {
      const path = api.files.pathForFile(file)
      if (path) onChange(path)
    } catch (error) {
      showError(error)
    }
  }

  const label = kind === 'source' ? t('transfer.source') : t('transfer.destination')
  const hint = kind === 'source' ? t('transfer.sourceHint') : t('transfer.destinationHint')
  const placeholder =
    kind === 'source' ? t('transfer.sourcePlaceholder') : t('transfer.destinationPlaceholder')

  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the entire field is a drag and drop target */}
      <div onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
        <div className="mb-2 flex min-h-6 items-center justify-between gap-2">
          <label htmlFor={inputId} className="text-xs font-semibold text-ink-2">
            {label}
          </label>
          {remote && (
            <Badge tone="info" icon={<Globe2 className="size-3" aria-hidden="true" />}>
              {t('transfer.remote')}
            </Badge>
          )}
        </div>

        <div
          className={cn(
            'relative flex items-center gap-1.5 rounded-2xl border border-line bg-surface-2 p-1.5 transition-[border-color,box-shadow,background-color] duration-150',
            'focus-within:border-brand/50 focus-within:bg-surface focus-within:ring-2 focus-within:ring-brand/15',
            dragging && 'border-brand bg-brand-soft/40 ring-2 ring-brand/20',
          )}
        >
          <input
            id={inputId}
            type="text"
            dir="ltr"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-describedby={hintId}
            className="min-w-0 flex-1 bg-transparent px-2.5 py-2 font-mono text-[13px] leading-5 text-ink outline-none placeholder:text-ink-3"
          />

          <div className="flex shrink-0 items-center gap-1">
            <Tooltip content={t('transfer.browseFolder')}>
              <IconButton
                label={t('transfer.browseFolder')}
                variant="ghost"
                size="sm"
                disabled={remote}
                onClick={() => void browse('directory')}
              >
                <FolderOpen className="size-4" />
              </IconButton>
            </Tooltip>
            {kind === 'source' && (
              <Tooltip content={t('transfer.browseFile')}>
                <IconButton
                  label={t('transfer.browseFile')}
                  variant="ghost"
                  size="sm"
                  disabled={remote}
                  onClick={() => void browse('file')}
                >
                  <File className="size-4" />
                </IconButton>
              </Tooltip>
            )}
          </div>

          {dragging && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl border-2 border-dashed border-brand bg-surface/90 px-3 text-xs font-medium text-brand backdrop-blur-sm">
              {t('transfer.drop')}
            </div>
          )}
        </div>

        <p id={hintId} className="mt-2 text-xs leading-5 text-ink-3">
          {hint}
        </p>
      </div>
    </>
  )
}
