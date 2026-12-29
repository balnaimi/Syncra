import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nullLogger } from '../../src/main/services/logger'
import { SchedulerService } from '../../src/main/services/scheduler'
import { createDefaultTransferOptions, createEmptyProgress } from '../../src/shared/defaults'
import type { JobSnapshot, TransferRequest } from '../../src/shared/types'
import { makeTempDir, removeTempDir } from '../helpers/temp'

let directory = ''
let filePath = ''

const request: TransferRequest = {
  source: '/source',
  destination: '/destination',
  options: createDefaultTransferOptions(),
}

const fakeJob: JobSnapshot = {
  id: 'job-1',
  label: 'Nightly',
  request,
  status: 'running',
  progress: createEmptyProgress(),
  queuedAt: 1,
  startedAt: 1,
  finishedAt: null,
  scheduled: true,
  queuePosition: null,
  error: null,
  result: null,
}

beforeEach(() => {
  directory = makeTempDir('syncra-scheduler-')
  filePath = join(directory, 'schedules.json')
})

afterEach(() => {
  removeTempDir(directory)
})

function makeService() {
  let time = 1000
  let id = 0
  const onRun = vi.fn(() => fakeJob)
  const onChanged = vi.fn()
  const onRunError = vi.fn()
  const service = new SchedulerService({
    filePath,
    logger: nullLogger,
    onRun,
    onChanged,
    onRunError,
    now: () => (time += 1),
    idFactory: () => `schedule-${++id}`,
  })
  return { service, onRun, onChanged, onRunError }
}

describe('SchedulerService', () => {
  it('creates, runs, toggles, updates, persists, and removes schedules', () => {
    const { service, onRun, onChanged } = makeService()
    const created = service.create({
      label: 'Nightly',
      cron: '0 2 * * *',
      enabled: false,
      request,
    })
    expect(created.id).toBe('schedule-1')
    expect(created.nextRunAt).toBeNull()
    expect(service.list()).toHaveLength(1)
    expect(onChanged).toHaveBeenCalled()

    expect(service.runNow(created.id)).toBe(fakeJob)
    expect(onRun).toHaveBeenCalledTimes(1)

    const enabled = service.setEnabled(created.id, true)
    expect(enabled[0]?.nextRunAt).not.toBeNull()
    const disabled = service.setEnabled(created.id, false)
    expect(disabled[0]?.nextRunAt).toBeNull()

    const updated = service.update(created.id, {
      label: 'Updated',
      cron: '*/30 * * * *',
      enabled: false,
      request,
    })
    expect(updated.label).toBe('Updated')
    expect(updated.cron).toBe('*/30 * * * *')

    const reloaded = makeService()
    expect(reloaded.service.list()[0]?.label).toBe('Updated')

    service.remove(created.id)
    expect(service.list()).toEqual([])
    service.dispose()
    reloaded.service.dispose()
  })

  it('rejects invalid labels, cron expressions, and missing schedules', () => {
    const { service } = makeService()
    expect(() =>
      service.create({ label: ' ', cron: '0 2 * * *', enabled: false, request }),
    ).toThrowError('schedule_label_required')
    expect(() =>
      service.create({ label: 'Bad', cron: 'not a cron', enabled: false, request }),
    ).toThrowError('cron_invalid')
    expect(() => service.remove('missing')).toThrowError('schedule_not_found')
    service.dispose()
  })
})
