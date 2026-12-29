import type {
  ApiErrorPayload,
  AppView,
  IpcResult,
  JobEvent,
  Language,
  PublicSettings,
  ScheduleInput,
  ScheduleView,
  TransferRequest,
  TransferStartInput,
} from '@shared/types'

export class ApiError extends Error {
  readonly code: string
  readonly detail: string | null
  readonly params?: Record<string, string | number>

  constructor(payload: ApiErrorPayload) {
    super(payload.code)
    this.name = 'ApiError'
    this.code = payload.code
    this.detail = payload.detail ?? null
    this.params = payload.params
  }
}

async function unwrap<T>(promise: Promise<IpcResult<T>>): Promise<T> {
  const result = await promise
  if (!result.ok) throw new ApiError(result.error)
  return result.value
}

export const api = {
  app: {
    info: () => unwrap(window.syncra.app.info()),
    locale: (language: Language) => unwrap(window.syncra.app.locale(language)),
    checkUpdates: () => unwrap(window.syncra.app.checkUpdates()),
    installUpdate: () => unwrap(window.syncra.app.installUpdate()),
    openExternal: (url: string) => unwrap(window.syncra.app.openExternal(url)),
    openDataFolder: () => unwrap(window.syncra.app.openDataFolder()),
    quit: () => unwrap(window.syncra.app.quit()),
  },
  settings: {
    get: () => unwrap(window.syncra.settings.get()),
    update: (patch: Partial<PublicSettings>) => unwrap(window.syncra.settings.update(patch)),
    getAutoStart: () => unwrap(window.syncra.settings.getAutoStart()),
    setAutoStart: (enabled: boolean) => unwrap(window.syncra.settings.setAutoStart(enabled)),
  },
  dialog: {
    selectPath: (kind: 'file' | 'directory') => unwrap(window.syncra.dialog.selectPath(kind)),
  },
  engine: {
    info: () => unwrap(window.syncra.engine.info()),
  },
  transfers: {
    start: (input: TransferStartInput) => unwrap(window.syncra.transfers.start(input)),
    cancel: (id: string) => unwrap(window.syncra.transfers.cancel(id)),
    pause: (id: string) => unwrap(window.syncra.transfers.pause(id)),
    resume: (id: string) => unwrap(window.syncra.transfers.resume(id)),
    retry: (id: string) => unwrap(window.syncra.transfers.retry(id)),
    list: () => unwrap(window.syncra.transfers.list()),
  },
  history: {
    list: () => unwrap(window.syncra.history.list()),
    clear: () => unwrap(window.syncra.history.clear()),
    exportCsv: () => unwrap(window.syncra.history.exportCsv()),
  },
  presets: {
    list: () => unwrap(window.syncra.presets.list()),
    save: (name: string, request: TransferRequest) =>
      unwrap(window.syncra.presets.save({ name, request })),
    remove: (id: string) => unwrap(window.syncra.presets.remove(id)),
  },
  schedules: {
    list: () => unwrap(window.syncra.schedules.list()),
    create: (input: ScheduleInput) => unwrap(window.syncra.schedules.create(input)),
    update: (id: string, input: ScheduleInput) => unwrap(window.syncra.schedules.update(id, input)),
    remove: (id: string) => unwrap(window.syncra.schedules.remove(id)),
    setEnabled: (id: string, enabled: boolean) =>
      unwrap(window.syncra.schedules.setEnabled(id, enabled)),
    runNow: (id: string) => unwrap(window.syncra.schedules.runNow(id)),
  },
  files: {
    pathForFile: (file: unknown) => window.syncra.files.pathForFile(file),
  },
}

export function onJobEvent(callback: (event: JobEvent) => void): () => void {
  return window.syncra.transfers.onEvent(callback)
}

export function onSchedulesChanged(callback: (schedules: ScheduleView[]) => void): () => void {
  return window.syncra.schedules.onChanged(callback)
}

export function onNavigate(callback: (view: AppView) => void): () => void {
  return window.syncra.navigation.onNavigate(callback)
}
