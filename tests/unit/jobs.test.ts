import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { EngineResult } from '../../src/main/engine/engine'
import { HistoryService } from '../../src/main/services/history'
import { JobManager } from '../../src/main/services/jobs'
import { nullLogger } from '../../src/main/services/logger'
import { createDefaultTransferOptions, createEmptyProgress } from '../../src/shared/defaults'
import type { JobEvent, JobSnapshot, TransferRequest } from '../../src/shared/types'
import { isTerminalJobStatus } from '../../src/shared/types'
import { FakeEngine } from '../helpers/fake-engine'
import { makeTempDir, removeTempDir } from '../helpers/temp'

let directory = ''

beforeEach(() => {
  directory = makeTempDir('syncra-jobs-')
})

afterEach(() => {
  removeTempDir(directory)
})

const request: TransferRequest = {
  source: '/source',
  destination: '/destination',
  options: createDefaultTransferOptions(),
}

function engineResult(overrides: Partial<EngineResult> = {}): EngineResult {
  return {
    status: 'completed',
    filesTransferred: 1,
    bytesTransferred: 100,
    exitCode: 0,
    error: null,
    progress: {
      ...createEmptyProgress(),
      percent: 100,
      filesTransferred: 1,
      bytesTransferred: 100,
    },
    ...overrides,
  }
}

function makeHarness() {
  let time = 1000
  let id = 0
  const fake = new FakeEngine()
  const history = new HistoryService(join(directory, 'history.json'), nullLogger)
  const emitted: JobEvent[] = []
  const terminals: JobSnapshot[] = []
  const manager = new JobManager({
    engine: fake.asEngine(),
    history,
    logger: nullLogger,
    emit: (event) => emitted.push(event),
    onTerminal: (job) => terminals.push(job),
    now: () => (time += 1),
    idFactory: () => `job-${++id}`,
  })
  return { fake, history, emitted, terminals, manager }
}

describe('JobManager', () => {
  it('runs one job at a time and promotes queued work', () => {
    const { fake, history, emitted, terminals, manager } = makeHarness()
    const first = manager.enqueue(request, { label: 'First' })
    const second = manager.enqueue(request, { label: 'Second' })

    expect(first.status).toBe('running')
    expect(second.status).toBe('queued')
    expect(second.queuePosition).toBe(1)
    expect(fake.runs).toHaveLength(1)

    fake.runs[0]?.callbacks.onFinish(engineResult())
    expect(fake.runs).toHaveLength(2)
    expect(terminals).toHaveLength(1)
    expect(history.list()).toHaveLength(1)
    expect(history.list()[0]?.label).toBe('First')
    expect(
      emitted.some(
        (event) =>
          event.type === 'updated' && event.job.id === first.id && event.job.status === 'completed',
      ),
    ).toBe(true)

    fake.runs[1]?.callbacks.onFinish(
      engineResult({
        status: 'failed',
        error: { code: 'rsync_exit', detail: 'boom' },
        exitCode: 23,
      }),
    )
    expect(history.list()).toHaveLength(2)
    expect(history.list()[0]?.status).toBe('failed')
    expect(terminals).toHaveLength(2)
  })

  it('pauses, resumes, and cancels running jobs', () => {
    const { fake, history, manager } = makeHarness()
    const job = manager.enqueue(request)
    manager.pause(job.id)
    expect(fake.runs[0]?.handle.pauseCalls).toBe(1)
    expect(manager.list()[0]?.status).toBe('paused')

    manager.resume(job.id)
    expect(fake.runs[0]?.handle.resumeCalls).toBe(1)
    expect(manager.list()[0]?.status).toBe('running')

    manager.cancel(job.id)
    expect(fake.runs[0]?.handle.cancelCalls).toBe(1)
    expect(manager.list()[0]?.status).toBe('canceling')

    fake.runs[0]?.callbacks.onFinish(
      engineResult({ status: 'canceled', error: null, exitCode: null }),
    )
    expect(history.list()[0]?.status).toBe('canceled')
    expect(() => manager.pause('missing')).toThrowError('job_not_found')
  })

  it('cancels queued jobs without adding history', () => {
    const { fake, history, manager } = makeHarness()
    manager.enqueue(request)
    const queued = manager.enqueue(request)
    manager.cancel(queued.id)

    const canceled = manager.list().find((item) => item.id === queued.id)
    expect(canceled?.status).toBe('canceled')
    expect(fake.runs).toHaveLength(1)
    expect(history.list()).toHaveLength(0)

    fake.runs[0]?.callbacks.onFinish(engineResult())
    expect(history.list()).toHaveLength(1)
    expect(fake.runs).toHaveLength(1)
  })

  it('retries finished jobs and refuses to retry active jobs', () => {
    const { fake, history, manager } = makeHarness()
    const job = manager.enqueue(request)
    expect(() => manager.retry(job.id)).toThrowError('job_not_finished')

    fake.runs[0]?.callbacks.onFinish(
      engineResult({ status: 'failed', error: { code: 'rsync_exit', detail: 'boom' } }),
    )
    const retried = manager.retry(job.id)
    expect(retried.id).not.toBe(job.id)
    expect(retried.status).toBe('running')
    expect(fake.runs).toHaveLength(2)
    expect(history.list()).toHaveLength(1)
  })

  it('reports engine information and only serializes snapshots', () => {
    const { fake, manager } = makeHarness()
    expect(manager.getEngineInfo()).toMatchObject({
      available: true,
      supported: true,
      source: 'system',
    })

    const job = manager.enqueue(request)
    expect(isTerminalJobStatus(job.status)).toBe(false)
    fake.resolved = { ...fake.resolved, available: false, version: null }
    expect(manager.getEngineInfo().available).toBe(false)
  })
})
