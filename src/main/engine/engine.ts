import { type ChildProcess, spawn } from 'node:child_process'
import { StringDecoder } from 'node:string_decoder'
import { createEmptyProgress } from '../../shared/transfers'
import type { JobProgress, TransferRequest } from '../../shared/types'
import { buildTransferArgs, buildVerifyArgs } from './args'
import {
  LineBuffer,
  parseItemizeLine,
  parseProgressLine,
  parseStatsLine,
  parseVerifyItemizeLine,
} from './parser'
import {
  isSupportedRsyncVersion,
  type ResolvedRsync,
  type ResolveRsyncOptions,
  resolveRsync,
} from './resolve'

export type EnginePhase = 'transferring' | 'verifying'

export interface EngineError {
  code: string
  detail: string | null
}

export interface EngineResult {
  status: 'completed' | 'failed' | 'canceled'
  filesTransferred: number
  bytesTransferred: number
  exitCode: number | null
  error: EngineError | null
  progress: JobProgress
}

export interface EngineCallbacks {
  onPhase(phase: EnginePhase): void
  onProgress(progress: JobProgress): void
  onFinish(result: EngineResult): void
}

export interface EngineHandle {
  pause(): void
  resume(): void
  cancel(): void
}

const MAX_TAIL_LINES = 30
const KILL_GRACE_MS = 3000

function appendTail(tail: string[], line: string): void {
  const trimmed = line.trim()
  if (!trimmed) return
  tail.push(trimmed)
  if (tail.length > MAX_TAIL_LINES) tail.splice(0, tail.length - MAX_TAIL_LINES)
}

function tailDetail(tail: string[]): string | null {
  return tail.length > 0 ? tail.join('\n') : null
}

function signalDetail(signal: NodeJS.Signals | null): string | null {
  return signal ? `Signal: ${signal}` : null
}

export class RsyncEngine {
  private readonly resolveOptions: ResolveRsyncOptions

  constructor(resolveOptions: ResolveRsyncOptions = {}) {
    this.resolveOptions = resolveOptions
  }

  resolve(): ResolvedRsync {
    return resolveRsync(this.resolveOptions)
  }

  run(request: TransferRequest, callbacks: EngineCallbacks): EngineHandle {
    const rsync = this.resolve()
    const progress: JobProgress = createEmptyProgress()
    let filesTransferred = 0
    let bytesTransferred = 0
    let activeChild: ChildProcess | null = null
    let canceled = false
    let paused = false
    let finished = false
    let killTimer: NodeJS.Timeout | null = null
    let finalFilesTransferred: number | null = null
    let finalBytesTransferred: number | null = null
    const transferStderr: string[] = []

    const finish = (
      status: EngineResult['status'],
      error: EngineError | null,
      exitCode: number | null,
    ): void => {
      if (finished) return
      finished = true
      if (killTimer) {
        clearTimeout(killTimer)
        killTimer = null
      }
      activeChild = null

      if (finalFilesTransferred !== null) filesTransferred = finalFilesTransferred
      if (finalBytesTransferred !== null) bytesTransferred = finalBytesTransferred
      if (status === 'completed') progress.percent = 100
      progress.filesTransferred = filesTransferred
      progress.bytesTransferred = bytesTransferred

      callbacks.onFinish({
        status,
        filesTransferred,
        bytesTransferred,
        exitCode,
        error,
        progress: { ...progress },
      })
    }

    const stopChild = (): void => {
      const child = activeChild
      // `child.killed` only means a signal was delivered once (for example
      // SIGSTOP when pausing), so liveness must be checked via exit/signal codes.
      if (!child || child.exitCode !== null || child.signalCode !== null) return
      if (paused) {
        try {
          child.kill('SIGCONT')
        } catch {
          // Ignore processes that have already exited.
        }
        paused = false
      }
      try {
        child.kill('SIGTERM')
      } catch {
        // Ignore processes that have already exited.
      }
      killTimer = setTimeout(() => {
        if (activeChild && activeChild.exitCode === null) {
          try {
            activeChild.kill('SIGKILL')
          } catch {
            // Ignore.
          }
        }
      }, KILL_GRACE_MS)
      killTimer.unref?.()
    }

    const handle: EngineHandle = {
      pause: () => {
        if (finished || canceled || paused || process.platform === 'win32') return
        const child = activeChild
        if (!child || child.exitCode !== null) return
        try {
          child.kill('SIGSTOP')
          paused = true
        } catch {
          // Ignore pause failures on unusual platforms.
        }
      },
      resume: () => {
        if (finished || canceled || !paused) return
        const child = activeChild
        if (!child || child.exitCode !== null) return
        try {
          child.kill('SIGCONT')
          paused = false
        } catch {
          // Ignore.
        }
      },
      cancel: () => {
        if (finished) return
        canceled = true
        stopChild()
      },
    }

    if (!rsync.available) {
      setImmediate(() => finish('failed', { code: 'rsync_unavailable', detail: null }, null))
      return handle
    }

    if (!isSupportedRsyncVersion(rsync.version)) {
      setImmediate(() => {
        finish(
          'failed',
          {
            code: 'rsync_unsupported',
            detail: rsync.version ? `rsync ${rsync.version}` : null,
          },
          null,
        )
      })
      return handle
    }

    const spawnProcess = (
      args: string[],
      onStdoutLine: (line: string) => void,
      onStderrLine: (line: string) => void,
      onClose: (code: number | null, signal: NodeJS.Signals | null) => void,
    ): void => {
      const child = spawn(rsync.path ?? 'rsync', args, {
        env: rsync.env,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      activeChild = child
      paused = false

      const stdoutDecoder = new StringDecoder('utf8')
      const stdoutBuffer = new LineBuffer()
      const stderrDecoder = new StringDecoder('utf8')
      const stderrBuffer = new LineBuffer()

      child.stdout?.on('data', (chunk: Buffer) => {
        if (finished) return
        for (const line of stdoutBuffer.push(stdoutDecoder.write(chunk))) {
          onStdoutLine(line)
        }
      })

      child.stderr?.on('data', (chunk: Buffer) => {
        for (const line of stderrBuffer.push(stderrDecoder.write(chunk))) {
          onStderrLine(line)
        }
      })

      child.on('error', (error: NodeJS.ErrnoException) => {
        if (finished) return
        if (canceled) {
          finish('canceled', null, null)
          return
        }
        const isMissing = error.code === 'ENOENT'
        finish(
          'failed',
          {
            code: isMissing ? 'rsync_unavailable' : 'spawn_failed',
            detail: error.message,
          },
          null,
        )
      })

      child.on('close', (code, signal) => {
        for (const line of stdoutBuffer.push(stdoutDecoder.end())) onStdoutLine(line)
        for (const line of stdoutBuffer.flush()) onStdoutLine(line)
        for (const line of stderrBuffer.push(stderrDecoder.end())) onStderrLine(line)
        for (const line of stderrBuffer.flush()) onStderrLine(line)
        if (finished) return
        if (activeChild === child) activeChild = null
        onClose(code, signal)
      })
    }

    const runVerification = (): void => {
      if (canceled) {
        finish('canceled', null, null)
        return
      }
      progress.percent = 100
      callbacks.onPhase('verifying')
      callbacks.onProgress({ ...progress })

      const verifyStderr: string[] = []
      let differenceCount = 0
      const examples: string[] = []

      spawnProcess(
        buildVerifyArgs(request),
        (line) => {
          const parsed = parseVerifyItemizeLine(line)
          if (!parsed?.isDifference) return
          differenceCount += 1
          if (examples.length < 10) examples.push(parsed.name)
        },
        (line) => appendTail(verifyStderr, line),
        (code, signal) => {
          if (canceled) {
            finish('canceled', null, code)
            return
          }
          if (code !== 0) {
            finish(
              'failed',
              {
                code: 'rsync_exit',
                detail: tailDetail(verifyStderr) ?? signalDetail(signal),
              },
              code,
            )
            return
          }
          if (differenceCount > 0) {
            finish(
              'failed',
              {
                code: 'verification_failed',
                detail: `${differenceCount} difference(s): ${examples.join(', ')}`.slice(0, 4000),
              },
              code,
            )
            return
          }
          finish('completed', null, code)
        },
      )
    }

    callbacks.onPhase('transferring')
    spawnProcess(
      buildTransferArgs(request),
      (line) => {
        const parsedProgress = parseProgressLine(line)
        if (parsedProgress) {
          bytesTransferred = parsedProgress.bytesTransferred
          progress.percent = parsedProgress.percent
          progress.bytesTransferred = bytesTransferred
          progress.speedBytesPerSec = parsedProgress.speedBytesPerSec
          progress.etaSeconds = parsedProgress.etaSeconds
          progress.filesTransferred = filesTransferred
          callbacks.onProgress({ ...progress })
          return
        }

        const item = parseItemizeLine(line)
        if (item) {
          if (item.isTransferredFile) filesTransferred += 1
          if (item.isFile) progress.currentFile = item.name
          progress.filesTransferred = filesTransferred
          callbacks.onProgress({ ...progress })
          return
        }

        const stats = parseStatsLine(line)
        if (stats.regularFilesTransferred != null) {
          finalFilesTransferred = stats.regularFilesTransferred
        }
        if (stats.totalTransferredFileSize != null) {
          finalBytesTransferred = stats.totalTransferredFileSize
        }
      },
      (line) => appendTail(transferStderr, line),
      (code, signal) => {
        if (canceled) {
          finish('canceled', null, code)
          return
        }
        if (code !== 0) {
          finish(
            'failed',
            {
              code: 'rsync_exit',
              detail: tailDetail(transferStderr) ?? signalDetail(signal),
            },
            code,
          )
          return
        }
        if (request.options.verifyAfter) {
          runVerification()
          return
        }
        finish('completed', null, code)
      },
    )

    return handle
  }
}
