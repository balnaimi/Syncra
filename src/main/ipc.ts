import { writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import {
  app,
  type BrowserWindow,
  dialog,
  type IpcMainInvokeEvent,
  ipcMain,
  type OpenDialogOptions,
  type OpenDialogReturnValue,
  type SaveDialogOptions,
  shell,
} from 'electron'
import type { ZodType } from 'zod'
import {
  APP_NAME,
  APP_VERSION_FALLBACK,
  AUTHOR_EMAIL,
  LICENSE_ID,
  RELEASES_URL,
  REPOSITORY_URL,
  WEBSITE_URL,
} from '../shared/constants'
import { IPC } from '../shared/ipc'
import {
  autoStartSchema,
  jobIdSchema,
  languageSchema,
  openExternalSchema,
  presetSaveSchema,
  scheduleCreateSchema,
  scheduleSetEnabledSchema,
  scheduleUpdateSchema,
  selectPathKindSchema,
  settingsPatchSchema,
  transferStartSchema,
} from '../shared/schemas'
import type {
  ApiErrorPayload,
  AppInfo,
  HistoryExportResult,
  IpcResult,
  PublicSettings,
} from '../shared/types'
import { AppError, isAppError } from './errors'
import type { AutoStartService } from './services/autostart'
import { isoDate, toCsv } from './services/csv'
import type { HistoryService } from './services/history'
import type { MainI18n } from './services/i18n'
import type { JobManager } from './services/jobs'
import type { Logger } from './services/logger'
import type { PresetsService } from './services/presets'
import type { SchedulerService } from './services/scheduler'
import type { SettingsService } from './services/settings'
import type { TransferService } from './services/transfers'
import type { UpdatesService } from './services/updates'
import { isHttpUrl } from './window'

export interface IpcContext {
  i18n: MainI18n
  settings: SettingsService
  autoStart: AutoStartService
  jobs: JobManager
  transfers: TransferService
  history: HistoryService
  presets: PresetsService
  schedules: SchedulerService
  updates: UpdatesService
  logger: Logger
  dataDir: string
  getWindow: () => BrowserWindow | null
  onSettingsChanged: (previous: PublicSettings, next: PublicSettings) => Promise<void>
}

function parseWith<T>(schema: ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value)
  if (!parsed.success) {
    throw new AppError('invalid_request', { detail: parsed.error.message })
  }
  return parsed.data
}

function register<T>(
  channel: string,
  handler: (event: IpcMainInvokeEvent, ...args: unknown[]) => T | Promise<T>,
): void {
  ipcMain.handle(channel, async (event, ...args): Promise<IpcResult<T>> => {
    try {
      const value = await handler(event, ...args)
      return { ok: true, value }
    } catch (error) {
      if (isAppError(error)) {
        const payload: ApiErrorPayload = { code: error.code }
        if (error.detail) payload.detail = error.detail
        if (error.params) payload.params = error.params
        return { ok: false, error: payload }
      }
      context.logger.error(`IPC handler failed: ${channel}`, error)
      return { ok: false, error: { code: 'internal_error' } }
    }
  })
}

let context: IpcContext

function buildAppInfo(): AppInfo {
  return {
    name: APP_NAME,
    version: app.getVersion() || APP_VERSION_FALLBACK,
    electronVersion: process.versions.electron ?? '',
    chromeVersion: process.versions.chrome ?? '',
    nodeVersion: process.versions.node,
    platform: process.platform,
    arch: process.arch,
    pauseSupported: process.platform !== 'win32',
    autoStartSupported: context.autoStart.isSupported(),
    updateSupported: context.updates.isInstallSupported(),
    homeDir: homedir(),
    engine: context.jobs.getEngineInfo(),
    repositoryUrl: REPOSITORY_URL,
    websiteUrl: WEBSITE_URL,
    releasesUrl: RELEASES_URL,
    authorEmail: AUTHOR_EMAIL,
    license: LICENSE_ID,
  }
}

async function exportHistoryCsv(): Promise<HistoryExportResult> {
  const entries = context.history.list()
  const headers = [
    'startedAt',
    'finishedAt',
    'status',
    'label',
    'source',
    'destination',
    'mode',
    'files',
    'bytes',
    'durationMs',
    'scheduled',
    'dryRun',
    'errorCode',
    'errorDetail',
  ].map((key) => context.i18n.t(`history.csv.${key}`))

  const rows = entries.map((entry) => [
    isoDate(entry.startedAt),
    isoDate(entry.finishedAt),
    context.i18n.t(`status.${entry.status}`),
    entry.label ?? '',
    entry.source,
    entry.destination,
    context.i18n.t(`transfer.modes.${entry.mode}`),
    String(entry.filesTransferred),
    String(entry.bytesTransferred),
    String(entry.durationMs),
    context.i18n.t(entry.scheduled ? 'common.yes' : 'common.no'),
    context.i18n.t(entry.dryRun ? 'common.yes' : 'common.no'),
    entry.errorCode ?? '',
    entry.errorDetail ?? '',
  ])

  const csv = toCsv(headers, rows)
  const fileName = `syncra-history-${new Date().toISOString().slice(0, 10)}.csv`
  const options: SaveDialogOptions = {
    title: context.i18n.t('history.exportDialog.title'),
    defaultPath: join(app.getPath('documents'), fileName),
    filters: [{ name: context.i18n.t('history.exportDialog.filter'), extensions: ['csv'] }],
    properties: ['createDirectory', 'showOverwriteConfirmation'],
  }

  const window = context.getWindow()
  const result = window
    ? await dialog.showSaveDialog(window, options)
    : await dialog.showSaveDialog(options)

  if (result.canceled || !result.filePath) {
    return { saved: false, path: null }
  }

  try {
    writeFileSync(result.filePath, csv, 'utf8')
  } catch (error) {
    throw new AppError('export_failed', {
      detail: error instanceof Error ? error.message : undefined,
      cause: error,
    })
  }

  return { saved: true, path: result.filePath }
}

function selectPath(kind: 'file' | 'directory'): Promise<string | null> {
  const properties: OpenDialogOptions['properties'] =
    kind === 'file' ? ['openFile'] : ['openDirectory', 'createDirectory']
  const window = context.getWindow()
  const perform = async (): Promise<OpenDialogReturnValue> =>
    window ? dialog.showOpenDialog(window, { properties }) : dialog.showOpenDialog({ properties })
  return perform().then((result) => (result.canceled ? null : (result.filePaths[0] ?? null)))
}

export function registerIpcHandlers(ipcContext: IpcContext): void {
  context = ipcContext

  register(IPC.appInfo, () => buildAppInfo())
  register(IPC.appLocale, (_event, payload) => {
    const language = parseWith(languageSchema, payload)
    const catalog = context.i18n.getCatalog(language)
    if (!catalog) throw new AppError('locale_unavailable', { params: { language } })
    return catalog
  })
  register(IPC.appCheckUpdates, () => context.updates.check())
  register(IPC.appInstallUpdate, () => context.updates.installUpdate())
  register(IPC.appOpenExternal, async (_event, payload) => {
    const url = parseWith(openExternalSchema, payload)
    if (!isHttpUrl(url)) throw new AppError('invalid_url')
    try {
      await shell.openExternal(url)
    } catch (error) {
      throw new AppError('open_external_failed', {
        detail: error instanceof Error ? error.message : undefined,
        cause: error,
      })
    }
  })
  register(IPC.appOpenDataFolder, async () => {
    const failure = await shell.openPath(context.dataDir)
    if (failure) throw new AppError('open_folder_failed', { detail: failure })
  })
  register(IPC.appQuit, () => {
    setImmediate(() => app.quit())
  })

  register(IPC.settingsGet, () => context.settings.getPublic())
  register(IPC.settingsUpdate, async (_event, payload) => {
    const patch = parseWith(settingsPatchSchema, payload)
    if (patch.language && !context.i18n.hasCatalog(patch.language)) {
      throw new AppError('locale_unavailable', { params: { language: patch.language } })
    }
    const previous = context.settings.getPublic()
    const next = context.settings.update(patch)
    await context.onSettingsChanged(previous, next)
    return next
  })
  register(IPC.autoStartGet, () => context.autoStart.isEnabled())
  register(IPC.autoStartSet, (_event, payload) => {
    const enabled = parseWith(autoStartSchema, payload)
    return context.autoStart.setEnabled(enabled)
  })

  register(IPC.dialogSelectPath, (_event, payload) => {
    const kind = parseWith(selectPathKindSchema, payload)
    return selectPath(kind)
  })
  register(IPC.engineInfo, () => context.jobs.getEngineInfo())

  register(IPC.transferStart, (_event, payload) => {
    const input = parseWith(transferStartSchema, payload)
    return context.transfers.start(input)
  })
  register(IPC.transferCancel, (_event, payload) => {
    context.jobs.cancel(parseWith(jobIdSchema, payload))
  })
  register(IPC.transferPause, (_event, payload) => {
    context.jobs.pause(parseWith(jobIdSchema, payload))
  })
  register(IPC.transferResume, (_event, payload) => {
    context.jobs.resume(parseWith(jobIdSchema, payload))
  })
  register(IPC.transferRetry, (_event, payload) => {
    return context.jobs.retry(parseWith(jobIdSchema, payload))
  })
  register(IPC.transferList, () => context.jobs.list())

  register(IPC.historyList, () => context.history.list())
  register(IPC.historyClear, () => {
    context.history.clear()
  })
  register(IPC.historyExportCsv, () => exportHistoryCsv())

  register(IPC.presetsList, () => context.presets.list())
  register(IPC.presetsSave, (_event, payload) => {
    const input = parseWith(presetSaveSchema, payload)
    const request = context.transfers.normalizeAndValidate(input.request)
    return context.presets.save({ name: input.name, request })
  })
  register(IPC.presetsRemove, (_event, payload) => {
    context.presets.remove(parseWith(jobIdSchema, payload))
  })

  register(IPC.schedulesList, () => context.schedules.list())
  register(IPC.schedulesCreate, (_event, payload) => {
    const input = parseWith(scheduleCreateSchema, payload)
    const request = context.transfers.normalizeAndValidate(input.request)
    return context.schedules.create({ ...input, request })
  })
  register(IPC.schedulesUpdate, (_event, payload) => {
    const input = parseWith(scheduleUpdateSchema, payload)
    const request = context.transfers.normalizeAndValidate(input.input.request)
    return context.schedules.update(input.id, { ...input.input, request })
  })
  register(IPC.schedulesRemove, (_event, payload) => {
    context.schedules.remove(parseWith(jobIdSchema, payload))
  })
  register(IPC.schedulesSetEnabled, (_event, payload) => {
    const input = parseWith(scheduleSetEnabledSchema, payload)
    return context.schedules.setEnabled(input.id, input.enabled)
  })
  register(IPC.schedulesRunNow, (_event, payload) => {
    return context.schedules.runNow(parseWith(jobIdSchema, payload))
  })
}
