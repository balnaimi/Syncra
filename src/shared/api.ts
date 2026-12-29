import type {
  AppInfo,
  AppView,
  EngineInfo,
  HistoryEntry,
  HistoryExportResult,
  IpcResult,
  JobEvent,
  JobSnapshot,
  Language,
  PathKind,
  Preset,
  PresetSaveInput,
  PresetSaveResult,
  PublicSettings,
  ScheduleInput,
  ScheduleView,
  TransferStartInput,
  TranslationCatalog,
  UpdateCheck,
  UpdateInstallResult,
} from './types'

export interface SyncraBridge {
  app: {
    info(): Promise<IpcResult<AppInfo>>
    locale(language: Language): Promise<IpcResult<TranslationCatalog>>
    checkUpdates(): Promise<IpcResult<UpdateCheck>>
    installUpdate(): Promise<IpcResult<UpdateInstallResult>>
    openExternal(url: string): Promise<IpcResult<void>>
    openDataFolder(): Promise<IpcResult<void>>
    quit(): Promise<IpcResult<void>>
  }
  settings: {
    get(): Promise<IpcResult<PublicSettings>>
    update(patch: Partial<PublicSettings>): Promise<IpcResult<PublicSettings>>
    getAutoStart(): Promise<IpcResult<boolean>>
    setAutoStart(enabled: boolean): Promise<IpcResult<boolean>>
  }
  dialog: {
    selectPath(kind: PathKind): Promise<IpcResult<string | null>>
  }
  engine: {
    info(): Promise<IpcResult<EngineInfo>>
  }
  transfers: {
    start(input: TransferStartInput): Promise<IpcResult<JobSnapshot>>
    cancel(id: string): Promise<IpcResult<void>>
    pause(id: string): Promise<IpcResult<void>>
    resume(id: string): Promise<IpcResult<void>>
    retry(id: string): Promise<IpcResult<JobSnapshot>>
    list(): Promise<IpcResult<JobSnapshot[]>>
    onEvent(callback: (event: JobEvent) => void): () => void
  }
  history: {
    list(): Promise<IpcResult<HistoryEntry[]>>
    clear(): Promise<IpcResult<void>>
    exportCsv(): Promise<IpcResult<HistoryExportResult>>
  }
  presets: {
    list(): Promise<IpcResult<Preset[]>>
    save(input: PresetSaveInput): Promise<IpcResult<PresetSaveResult>>
    remove(id: string): Promise<IpcResult<void>>
  }
  schedules: {
    list(): Promise<IpcResult<ScheduleView[]>>
    create(input: ScheduleInput): Promise<IpcResult<ScheduleView>>
    update(id: string, input: ScheduleInput): Promise<IpcResult<ScheduleView>>
    remove(id: string): Promise<IpcResult<void>>
    setEnabled(id: string, enabled: boolean): Promise<IpcResult<ScheduleView[]>>
    runNow(id: string): Promise<IpcResult<JobSnapshot>>
    onChanged(callback: (schedules: ScheduleView[]) => void): () => void
  }
  navigation: {
    onNavigate(callback: (view: AppView) => void): () => void
  }
  files: {
    pathForFile(file: unknown): string
  }
}
