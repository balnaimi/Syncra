import { randomUUID } from 'node:crypto'
import { MAX_SESSION_JOBS } from '../../shared/constants'
import { createEmptyProgress } from '../../shared/defaults'
import {
  type EngineInfo,
  isTerminalJobStatus,
  type JobEvent,
  type JobProgress,
  type JobSnapshot,
  type JobStatus,
  type TransferRequest,
} from '../../shared/types'
import type { EngineHandle, EngineResult, RsyncEngine } from '../engine/engine'
import { isSupportedRsyncVersion } from '../engine/resolve'
import { AppError } from '../errors'
import type { HistoryService } from './history'
import type { Logger } from './logger'

interface JobRecord {
  snapshot: JobSnapshot
  handle: EngineHandle | null
  lastEmitAt: number
}

export interface JobManagerOptions {
  engine: RsyncEngine
  history: HistoryService
  logger: Logger
  emit: (event: JobEvent) => void
  onTerminal?: (job: JobSnapshot) => void
  now?: () => number
  idFactory?: () => string
  maxConcurrent?: number
}

export interface EnqueueOptions {
  label?: string | null
  scheduled?: boolean
}

const PROGRESS_EMIT_INTERVAL_MS = 100

function cloneJob(job: JobSnapshot): JobSnapshot {
  return {
    ...job,
    request: {
      ...job.request,
      options: {
        ...job.request.options,
        excludePatterns: [...job.request.options.excludePatterns],
      },
    },
    progress: { ...job.progress },
    error: job.error ? { ...job.error } : null,
    result: job.result ? { ...job.result } : null,
  }
}

function statusRank(status: JobStatus): number {
  if (status === 'running') return 0
  if (status === 'verifying') return 1
  if (status === 'canceling') return 2
  if (status === 'paused') return 3
  if (status === 'queued') return 4
  return 5
}

export class JobManager {
  private readonly engine: RsyncEngine
  private readonly history: HistoryService
  private readonly logger: Logger
  private readonly emitEvent: (event: JobEvent) => void
  private readonly onTerminal?: (job: JobSnapshot) => void
  private readonly now: () => number
  private readonly idFactory: () => string
  private readonly maxConcurrent: number
  private readonly jobs = new Map<string, JobRecord>()
  private readonly activeIds = new Set<string>()
  private queue: string[] = []

  constructor(options: JobManagerOptions) {
    this.engine = options.engine
    this.history = options.history
    this.logger = options.logger
    this.emitEvent = options.emit
    this.onTerminal = options.onTerminal
    this.now = options.now ?? Date.now
    this.idFactory = options.idFactory ?? randomUUID
    this.maxConcurrent = options.maxConcurrent ?? 1
  }

  getEngineInfo(): EngineInfo {
    const resolved = this.engine.resolve()
    return {
      available: resolved.available,
      supported: isSupportedRsyncVersion(resolved.version),
      source: resolved.source,
      path: resolved.path,
      version: resolved.version,
    }
  }

  enqueue(request: TransferRequest, options: EnqueueOptions = {}): JobSnapshot {
    const id = this.idFactory()
    const label = options.label?.trim() ? options.label.trim() : null
    const snapshot: JobSnapshot = {
      id,
      label,
      request,
      status: 'queued',
      progress: createEmptyProgress(),
      queuedAt: this.now(),
      startedAt: null,
      finishedAt: null,
      scheduled: options.scheduled ?? false,
      queuePosition: null,
      error: null,
      result: null,
    }
    const record: JobRecord = { snapshot, handle: null, lastEmitAt: 0 }
    this.jobs.set(id, record)
    this.queue.push(id)
    this.refreshQueuePositions()
    this.pump()
    return cloneJob(record.snapshot)
  }

  list(): JobSnapshot[] {
    const jobs = [...this.jobs.values()]
    jobs.sort((a, b) => {
      const rankDifference = statusRank(a.snapshot.status) - statusRank(b.snapshot.status)
      if (rankDifference !== 0) return rankDifference
      if (a.snapshot.status === 'queued') {
        return (a.snapshot.queuePosition ?? 0) - (b.snapshot.queuePosition ?? 0)
      }
      if (isTerminalJobStatus(a.snapshot.status) && isTerminalJobStatus(b.snapshot.status)) {
        return (b.snapshot.finishedAt ?? 0) - (a.snapshot.finishedAt ?? 0)
      }
      return a.snapshot.queuedAt - b.snapshot.queuedAt
    })
    return jobs.map((record) => cloneJob(record.snapshot))
  }

  pause(id: string): void {
    if (process.platform === 'win32') throw new AppError('pause_unsupported')
    const record = this.requireJob(id)
    if (record.snapshot.status !== 'running') throw new AppError('job_not_pausable')
    if (!record.handle) throw new AppError('job_not_pausable')
    record.handle.pause()
    record.snapshot.status = 'paused'
    this.emitUpdate(record, true)
  }

  resume(id: string): void {
    const record = this.requireJob(id)
    if (record.snapshot.status !== 'paused') throw new AppError('job_not_resumable')
    if (!record.handle) throw new AppError('job_not_resumable')
    record.handle.resume()
    record.snapshot.status = 'running'
    this.emitUpdate(record, true)
  }

  cancel(id: string): void {
    const record = this.requireJob(id)
    if (isTerminalJobStatus(record.snapshot.status)) return

    if (record.snapshot.status === 'queued') {
      this.queue = this.queue.filter((queuedId) => queuedId !== id)
      record.snapshot.status = 'canceled'
      record.snapshot.queuePosition = null
      record.snapshot.finishedAt = this.now()
      record.snapshot.result = {
        status: 'canceled',
        filesTransferred: 0,
        bytesTransferred: 0,
        durationMs: 0,
        exitCode: null,
      }
      this.emitUpdate(record, true)
      this.refreshQueuePositions()
      this.pruneFinished()
      this.pump()
      return
    }

    if (record.snapshot.status === 'canceling') return
    record.snapshot.status = 'canceling'
    this.emitUpdate(record, true)
    record.handle?.cancel()
  }

  retry(id: string): JobSnapshot {
    const record = this.requireJob(id)
    if (!isTerminalJobStatus(record.snapshot.status)) {
      throw new AppError('job_not_finished')
    }
    return this.enqueue(
      {
        ...record.snapshot.request,
        options: {
          ...record.snapshot.request.options,
          excludePatterns: [...record.snapshot.request.options.excludePatterns],
        },
      },
      { label: record.snapshot.label, scheduled: false },
    )
  }

  cancelAll(): void {
    const ids = [...this.jobs.values()]
      .filter((record) => !isTerminalJobStatus(record.snapshot.status))
      .map((record) => record.snapshot.id)
    for (const id of ids) {
      try {
        this.cancel(id)
      } catch {
        // The application is exiting; there is nothing else to do.
      }
    }
  }

  private requireJob(id: string): JobRecord {
    const record = this.jobs.get(id)
    if (!record) throw new AppError('job_not_found')
    return record
  }

  private pump(): void {
    while (this.activeIds.size < this.maxConcurrent && this.queue.length > 0) {
      const id = this.queue.shift()
      if (!id) break
      const record = this.jobs.get(id)
      if (record?.snapshot.status !== 'queued') continue
      this.start(record)
    }
    this.refreshQueuePositions()
  }

  private start(record: JobRecord): void {
    const { snapshot } = record
    snapshot.status = 'running'
    snapshot.startedAt = this.now()
    snapshot.queuePosition = null
    this.activeIds.add(snapshot.id)
    this.emitUpdate(record, true)

    const callbacks = {
      onPhase: (phase: 'transferring' | 'verifying'): void => {
        if (phase !== 'verifying') return
        if (snapshot.status === 'canceling' || isTerminalJobStatus(snapshot.status)) return
        snapshot.status = 'verifying'
        this.emitUpdate(record, true)
      },
      onProgress: (progress: JobProgress): void => {
        if (snapshot.status === 'canceling' || isTerminalJobStatus(snapshot.status)) return
        snapshot.progress = { ...progress }
        if (snapshot.status === 'running') this.emitUpdate(record, false)
      },
      onFinish: (result: EngineResult): void => {
        this.finalize(record, result)
      },
    }

    try {
      record.handle = this.engine.run(snapshot.request, callbacks)
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      this.finalize(record, {
        status: 'failed',
        filesTransferred: 0,
        bytesTransferred: 0,
        exitCode: null,
        error: { code: 'spawn_failed', detail },
        progress: createEmptyProgress(),
      })
    }
  }

  private finalize(record: JobRecord, result: EngineResult): void {
    const { snapshot } = record
    if (isTerminalJobStatus(snapshot.status)) return
    if (!this.activeIds.has(snapshot.id)) {
      // A job that was never started is canceled directly; this guard keeps
      // late engine callbacks from creating a second history entry.
      if (snapshot.status !== 'canceling') return
    }

    const finishedAt = this.now()
    const startedAt = snapshot.startedAt ?? snapshot.queuedAt
    const durationMs = Math.max(0, finishedAt - startedAt)

    snapshot.status = result.status
    snapshot.finishedAt = finishedAt
    snapshot.progress = { ...result.progress }
    snapshot.error = result.error ? { ...result.error } : null
    snapshot.result = {
      status: result.status,
      filesTransferred: result.filesTransferred,
      bytesTransferred: result.bytesTransferred,
      durationMs,
      exitCode: result.exitCode,
    }
    snapshot.queuePosition = null
    record.handle = null
    this.activeIds.delete(snapshot.id)
    this.queue = this.queue.filter((queuedId) => queuedId !== snapshot.id)

    if (snapshot.startedAt !== null) {
      this.history.add({
        id: snapshot.id,
        label: snapshot.label,
        source: snapshot.request.source,
        destination: snapshot.request.destination,
        mode: snapshot.request.options.mode,
        status: result.status,
        filesTransferred: result.filesTransferred,
        bytesTransferred: result.bytesTransferred,
        durationMs,
        startedAt: snapshot.startedAt,
        finishedAt,
        scheduled: snapshot.scheduled,
        dryRun: snapshot.request.options.dryRun,
        errorCode: result.error?.code ?? null,
        errorDetail: result.error?.detail ?? null,
      })
    }

    if (result.status === 'failed') {
      this.logger.warn(`Transfer ${snapshot.id} failed: ${result.error?.code ?? 'unknown'}`)
    }

    this.emitUpdate(record, true)
    this.onTerminal?.(cloneJob(snapshot))
    this.pruneFinished()
    this.pump()
  }

  private refreshQueuePositions(): void {
    for (let index = 0; index < this.queue.length; index += 1) {
      const id = this.queue[index]
      if (!id) continue
      const record = this.jobs.get(id)
      if (record?.snapshot.status !== 'queued') continue
      const position = index + 1
      if (record.snapshot.queuePosition !== position) {
        record.snapshot.queuePosition = position
        this.emitUpdate(record, true)
      }
    }
  }

  private pruneFinished(): void {
    const finished = [...this.jobs.values()]
      .filter((record) => isTerminalJobStatus(record.snapshot.status))
      .sort((a, b) => (a.snapshot.finishedAt ?? 0) - (b.snapshot.finishedAt ?? 0))
    while (finished.length > MAX_SESSION_JOBS) {
      const record = finished.shift()
      if (!record) break
      this.jobs.delete(record.snapshot.id)
      this.emitEvent({ type: 'removed', id: record.snapshot.id })
    }
  }

  private emitUpdate(record: JobRecord, force: boolean): void {
    const timestamp = this.now()
    if (
      !force &&
      record.snapshot.status === 'running' &&
      timestamp - record.lastEmitAt < PROGRESS_EMIT_INTERVAL_MS
    ) {
      return
    }
    record.lastEmitAt = timestamp
    this.emitEvent({ type: 'updated', job: cloneJob(record.snapshot) })
  }
}
