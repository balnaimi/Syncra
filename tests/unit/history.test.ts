import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { HistoryService } from '../../src/main/services/history'
import { nullLogger } from '../../src/main/services/logger'
import type { HistoryEntry } from '../../src/shared/types'
import { makeTempDir, removeTempDir } from '../helpers/temp'

let directory = ''
let filePath = ''

beforeEach(() => {
  directory = makeTempDir('syncra-history-')
  filePath = join(directory, 'history.json')
})

afterEach(() => {
  removeTempDir(directory)
})

function entry(id: string, finishedAt: number): HistoryEntry {
  return {
    id,
    label: null,
    source: '/source',
    destination: '/destination',
    mode: 'copy',
    status: 'completed',
    filesTransferred: 1,
    bytesTransferred: 10,
    durationMs: 5,
    startedAt: finishedAt - 5,
    finishedAt,
    scheduled: false,
    dryRun: false,
    errorCode: null,
    errorDetail: null,
  }
}

describe('HistoryService', () => {
  it('keeps the newest entry first and clears on request', () => {
    const service = new HistoryService(filePath, nullLogger)
    service.add(entry('one', 100))
    service.add(entry('two', 200))
    expect(service.list().map((item) => item.id)).toEqual(['two', 'one'])
    service.clear()
    expect(service.list()).toEqual([])
  })
})
