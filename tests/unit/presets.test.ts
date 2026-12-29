import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isAppError } from '../../src/main/errors'
import { nullLogger } from '../../src/main/services/logger'
import { PresetsService } from '../../src/main/services/presets'
import { createDefaultTransferOptions } from '../../src/shared/defaults'
import type { TransferRequest } from '../../src/shared/types'
import { makeTempDir, removeTempDir } from '../helpers/temp'

let directory = ''
let filePath = ''

const request: TransferRequest = {
  source: '/source',
  destination: '/destination',
  options: createDefaultTransferOptions(),
}

beforeEach(() => {
  directory = makeTempDir('syncra-presets-')
  filePath = join(directory, 'presets.json')
})

afterEach(() => {
  removeTempDir(directory)
})

function makeService(): PresetsService {
  let time = 1000
  let id = 0
  return new PresetsService(filePath, nullLogger, {
    now: () => (time += 1),
    idFactory: () => `preset-${++id}`,
  })
}

describe('PresetsService', () => {
  it('creates, lists, updates, and removes presets', () => {
    const service = makeService()
    expect(service.list()).toEqual([])

    const created = service.save({ name: 'Weekly', request })
    expect(created.updated).toBe(false)
    expect(created.preset.name).toBe('Weekly')
    expect(service.list()).toHaveLength(1)

    const updated = service.save({ name: ' weekly ', request })
    expect(updated.updated).toBe(true)
    expect(updated.preset.id).toBe(created.preset.id)
    expect(updated.preset.name).toBe('weekly')

    service.save({ name: 'Second', request })
    expect(service.list()).toHaveLength(2)
    expect(service.list()[0]?.name).toBe('Second')

    service.remove(created.preset.id)
    expect(service.list()).toHaveLength(1)
  })

  it('rejects empty names and missing presets', () => {
    const service = makeService()
    try {
      service.save({ name: '   ', request })
      throw new Error('expected save to fail')
    } catch (error) {
      expect(isAppError(error)).toBe(true)
      if (isAppError(error)) expect(error.code).toBe('preset_name_required')
    }

    try {
      service.remove('missing')
      throw new Error('expected removal to fail')
    } catch (error) {
      expect(isAppError(error)).toBe(true)
      if (isAppError(error)) expect(error.code).toBe('preset_not_found')
    }
  })
})
