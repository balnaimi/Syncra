export const LANGUAGES = ['en', 'ar'] as const
export type Language = (typeof LANGUAGES)[number]

export const THEMES = ['system', 'light', 'dark'] as const
export type ThemePreference = (typeof THEMES)[number]

export const CLOSE_BEHAVIORS = ['background', 'quit', 'ask'] as const
export type CloseBehavior = (typeof CLOSE_BEHAVIORS)[number]

export const UI_MODES = ['simple', 'advanced'] as const
export type UiMode = (typeof UI_MODES)[number]

export const TRANSFER_MODES = ['copy', 'mirror', 'move'] as const
export type TransferMode = (typeof TRANSFER_MODES)[number]

export const CONFLICT_POLICIES = ['overwrite', 'skip', 'rename', 'update'] as const
export type ConflictPolicy = (typeof CONFLICT_POLICIES)[number]

export const JOB_STATUSES = [
  'queued',
  'running',
  'paused',
  'verifying',
  'canceling',
  'completed',
  'failed',
  'canceled',
] as const
export type JobStatus = (typeof JOB_STATUSES)[number]

export const TERMINAL_JOB_STATUSES = ['completed', 'failed', 'canceled'] as const
export type TerminalJobStatus = (typeof TERMINAL_JOB_STATUSES)[number]

export const APP_VIEWS = [
  'transfer',
  'activity',
  'history',
  'schedules',
  'presets',
  'guide',
  'settings',
] as const
export type AppView = (typeof APP_VIEWS)[number]

export type PathKind = 'file' | 'directory'

export interface TransferOptions {
  mode: TransferMode
  conflict: ConflictPolicy
  checksum: boolean
  verifyAfter: boolean
  dryRun: boolean
  followSymlinks: boolean
  compress: boolean
  bandwidthLimitKbps: number | null
  excludePatterns: string[]
  sshCommand: string | null
}

export interface TransferRequest {
  source: string
  destination: string
  options: TransferOptions
}

export interface TransferStartInput {
  request: TransferRequest
  label: string | null
}

export interface JobProgress {
  percent: number | null
  bytesTransferred: number
  speedBytesPerSec: number | null
  etaSeconds: number | null
  currentFile: string | null
  filesTransferred: number
}

export interface JobError {
  code: string
  detail: string | null
}

export interface JobResult {
  status: TerminalJobStatus
  filesTransferred: number
  bytesTransferred: number
  durationMs: number
  exitCode: number | null
}

export interface JobSnapshot {
  id: string
  label: string | null
  request: TransferRequest
  status: JobStatus
  progress: JobProgress
  queuedAt: number
  startedAt: number | null
  finishedAt: number | null
  scheduled: boolean
  queuePosition: number | null
  error: JobError | null
  result: JobResult | null
}

export interface HistoryEntry {
  id: string
  label: string | null
  source: string
  destination: string
  mode: TransferMode
  status: TerminalJobStatus
  filesTransferred: number
  bytesTransferred: number
  durationMs: number
  startedAt: number
  finishedAt: number
  scheduled: boolean
  dryRun: boolean
  errorCode: string | null
  errorDetail: string | null
}

export interface Preset {
  id: string
  name: string
  request: TransferRequest
  createdAt: number
  updatedAt: number
}

export interface PresetSaveInput {
  name: string
  request: TransferRequest
}

export interface PresetSaveResult {
  preset: Preset
  updated: boolean
}

export interface Schedule {
  id: string
  label: string
  cron: string
  enabled: boolean
  request: TransferRequest
  createdAt: number
}

export interface ScheduleView extends Schedule {
  nextRunAt: number | null
}

export interface ScheduleInput {
  label: string
  cron: string
  enabled: boolean
  request: TransferRequest
}

export interface PublicSettings {
  language: Language
  theme: ThemePreference
  closeBehavior: CloseBehavior
  notifications: boolean
  autoUpdate: boolean
  uiMode: UiMode
}

export interface AppSettings extends PublicSettings {
  backgroundNotified: boolean
}

export type EngineSource = 'env' | 'bundled' | 'system' | null

export interface EngineInfo {
  available: boolean
  supported: boolean
  source: EngineSource
  path: string | null
  version: string | null
}

export interface AppInfo {
  name: string
  version: string
  electronVersion: string
  chromeVersion: string
  nodeVersion: string
  platform: string
  arch: string
  pauseSupported: boolean
  autoStartSupported: boolean
  updateSupported: boolean
  homeDir: string
  engine: EngineInfo
  repositoryUrl: string
  websiteUrl: string
  releasesUrl: string
  authorEmail: string
  license: string
}

export interface UpdateAsset {
  name: string
  url: string
  size: number
}

export interface UpdateInfo {
  available: boolean
  currentVersion: string
  latestVersion: string
  tagName: string
  title: string
  notes: string
  publishedAt: string | null
  releaseUrl: string
  assets: UpdateAsset[]
}

export type UpdateStatus = 'available' | 'up-to-date' | 'error'

export interface UpdateCheck {
  status: UpdateStatus
  info: UpdateInfo | null
  error: string | null
}

export type UpdateInstallResult =
  { status: 'installed'; version: string } | { status: 'up-to-date'; version: string }

export interface HistoryExportResult {
  saved: boolean
  path: string | null
}

export type TranslationCatalog = Record<string, unknown>

export interface ApiErrorPayload {
  code: string
  detail?: string
  params?: Record<string, string | number>
}

export type IpcResult<T> = { ok: true; value: T } | { ok: false; error: ApiErrorPayload }

export type JobEvent = { type: 'updated'; job: JobSnapshot } | { type: 'removed'; id: string }

export function isTerminalJobStatus(status: JobStatus): status is TerminalJobStatus {
  return status === 'completed' || status === 'failed' || status === 'canceled'
}
