import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  type EngineHandle,
  type EnginePhase,
  type EngineResult,
  RsyncEngine,
} from '../../src/main/engine/engine'
import { isSupportedRsyncVersion } from '../../src/main/engine/resolve'
import { createDefaultTransferOptions, createEmptyProgress } from '../../src/shared/defaults'
import type { JobProgress, TransferOptions, TransferRequest } from '../../src/shared/types'
import { makeTempDir, removeTempDir } from '../helpers/temp'

const probe = new RsyncEngine()
const resolved = probe.resolve()
const available = resolved.available && isSupportedRsyncVersion(resolved.version)
const engine = new RsyncEngine()

let directory = ''
let source = ''
let destination = ''

beforeEach(() => {
  directory = makeTempDir('syncra-engine-')
  source = join(directory, 'source')
  destination = join(directory, 'destination')
  mkdirSync(source, { recursive: true })
  mkdirSync(destination, { recursive: true })
})

afterEach(() => {
  removeTempDir(directory)
})

function makeRequest(
  overrides: Partial<TransferOptions> = {},
  sourcePath = `${source}/`,
  destinationPath = `${destination}/`,
): TransferRequest {
  return {
    source: sourcePath,
    destination: destinationPath,
    options: { ...createDefaultTransferOptions(), ...overrides },
  }
}

interface CollectedRun {
  result: EngineResult
  phases: EnginePhase[]
  progress: JobProgress[]
}

function run(request: TransferRequest): Promise<CollectedRun> {
  return new Promise((resolve) => {
    const phases: EnginePhase[] = []
    const progress: JobProgress[] = []
    engine.run(request, {
      onPhase: (phase) => phases.push(phase),
      onProgress: (entry) => progress.push(entry),
      onFinish: (result) => resolve({ result, phases, progress }),
    })
  })
}

describe.skipIf(!available)('rsync engine integration', () => {
  it('copies files and reports progress', async () => {
    writeFileSync(join(source, 'hello.txt'), 'hello from syncra\n')
    writeFileSync(join(source, 'data.bin'), Buffer.alloc(1_000_000, 3))

    const { result, progress } = await run(makeRequest())
    expect(result.status).toBe('completed')
    expect(result.filesTransferred).toBe(2)
    expect(result.bytesTransferred).toBeGreaterThan(1_000_000)
    expect(result.progress.percent).toBe(100)
    expect(readFileSync(join(destination, 'hello.txt'), 'utf8')).toBe('hello from syncra\n')
    expect(progress.some((entry) => entry.bytesTransferred > 0)).toBe(true)
  })

  it('verifies the destination after copying', async () => {
    writeFileSync(join(source, 'hello.txt'), 'verified\n')
    const { result, phases } = await run(makeRequest({ verifyAfter: true }))
    expect(result.status).toBe('completed')
    expect(phases).toContain('verifying')
  })

  it('mirrors and deletes extra destination files', async () => {
    writeFileSync(join(source, 'keep.txt'), 'keep\n')
    writeFileSync(join(destination, 'extra.txt'), 'remove\n')

    const { result } = await run(makeRequest({ mode: 'mirror' }))
    expect(result.status).toBe('completed')
    expect(existsSync(join(destination, 'keep.txt'))).toBe(true)
    expect(existsSync(join(destination, 'extra.txt'))).toBe(false)
  })

  it('moves files and removes them from the source', async () => {
    writeFileSync(join(source, 'move.txt'), 'move me\n')
    const { result } = await run(makeRequest({ mode: 'move' }))
    expect(result.status).toBe('completed')
    expect(existsSync(join(destination, 'move.txt'))).toBe(true)
    expect(existsSync(join(source, 'move.txt'))).toBe(false)
  })

  it('previews without writing files', async () => {
    writeFileSync(join(source, 'preview.txt'), 'preview\n')
    const { result } = await run(makeRequest({ dryRun: true }))
    expect(result.status).toBe('completed')
    expect(existsSync(join(destination, 'preview.txt'))).toBe(false)
  })

  it('honors exclude patterns', async () => {
    mkdirSync(join(source, '.cache'), { recursive: true })
    writeFileSync(join(source, '.cache', 'hidden.txt'), 'hidden\n')
    writeFileSync(join(source, 'visible.txt'), 'visible\n')
    const { result } = await run(makeRequest({ excludePatterns: ['.cache'] }))
    expect(result.status).toBe('completed')
    expect(existsSync(join(destination, '.cache'))).toBe(false)
    expect(existsSync(join(destination, 'visible.txt'))).toBe(true)
  })

  it('skips existing files when requested', async () => {
    writeFileSync(join(source, 'conflict.txt'), 'new\n')
    writeFileSync(join(destination, 'conflict.txt'), 'old\n')
    const { result } = await run(makeRequest({ conflict: 'skip' }))
    expect(result.status).toBe('completed')
    expect(readFileSync(join(destination, 'conflict.txt'), 'utf8')).toBe('old\n')
  })

  it('backs up replaced files when requested', async () => {
    writeFileSync(join(source, 'conflict.txt'), 'new content\n')
    writeFileSync(join(destination, 'conflict.txt'), 'old\n')
    const { result } = await run(makeRequest({ conflict: 'rename' }))
    expect(result.status).toBe('completed')
    expect(readFileSync(join(destination, 'conflict.txt'), 'utf8')).toBe('new content\n')
    expect(readFileSync(join(destination, 'conflict.txt.syncra-backup'), 'utf8')).toBe('old\n')
  })

  it('cancels a transfer after it was paused and resumed', async () => {
    writeFileSync(join(source, 'large.bin'), Buffer.alloc(16 * 1024 * 1024, 2))
    const request = makeRequest({ bandwidthLimitKbps: 64 })
    let handle: EngineHandle | null = null
    let paused = false
    let resumed = false
    const result = await new Promise<EngineResult>((resolve) => {
      handle = engine.run(request, {
        onPhase: () => undefined,
        onProgress: (progress) => {
          if (progress.bytesTransferred > 0 && !paused) {
            paused = true
            handle?.pause()
            // The child is stopped now, so no further progress events arrive.
            // Resume and cancel from a timer to exercise the post-pause path.
            setTimeout(() => {
              resumed = true
              handle?.resume()
              handle?.cancel()
            }, 500)
          }
        },
        onFinish: resolve,
      })
    })
    expect(paused).toBe(true)
    expect(resumed).toBe(true)
    expect(result.status).toBe('canceled')
  })

  it('cancels a running transfer', async () => {
    writeFileSync(join(source, 'large.bin'), Buffer.alloc(20 * 1024 * 1024, 9))
    const request = makeRequest({ bandwidthLimitKbps: 256 })
    let handle: EngineHandle | null = null
    let canceled = false
    const result = await new Promise<EngineResult>((resolve) => {
      handle = engine.run(request, {
        onPhase: () => undefined,
        onProgress: (progress) => {
          if (!canceled && progress.bytesTransferred > 0) {
            canceled = true
            handle?.cancel()
          }
        },
        onFinish: resolve,
      })
    })
    expect(result.status).toBe('canceled')
    expect(createEmptyProgress().percent).toBeNull()
  })
})
