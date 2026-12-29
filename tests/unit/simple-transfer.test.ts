import { describe, expect, it } from 'vitest'
import { createSimpleTransferRequest } from '../../src/renderer/src/lib/transfer'
import { isViewAvailable } from '../../src/shared/views'

describe('simple transfer requests', () => {
  it('copies with defaults and ignores advanced options', () => {
    const request = createSimpleTransferRequest('/tmp/source', '/tmp/destination', 'copy')
    expect(request).toEqual({
      source: '/tmp/source',
      destination: '/tmp/destination',
      options: {
        mode: 'copy',
        conflict: 'overwrite',
        checksum: false,
        verifyAfter: false,
        dryRun: false,
        followSymlinks: false,
        compress: false,
        bandwidthLimitKbps: null,
        excludePatterns: [],
        sshCommand: null,
      },
    })
  })

  it('maps sync to mirror with the same safe defaults', () => {
    const request = createSimpleTransferRequest('/tmp/source', '/tmp/destination', 'sync')
    expect(request.options.mode).toBe('mirror')
    expect(request.options.dryRun).toBe(false)
    expect(request.options.verifyAfter).toBe(false)
    expect(request.options.conflict).toBe('overwrite')
  })
})

describe('view availability by interface mode', () => {
  it('hides only the advanced pages in simple mode', () => {
    expect(isViewAvailable('transfer', 'simple')).toBe(true)
    expect(isViewAvailable('activity', 'simple')).toBe(true)
    expect(isViewAvailable('guide', 'simple')).toBe(true)
    expect(isViewAvailable('settings', 'simple')).toBe(true)
    expect(isViewAvailable('history', 'simple')).toBe(false)
    expect(isViewAvailable('schedules', 'simple')).toBe(false)
    expect(isViewAvailable('presets', 'simple')).toBe(false)
  })

  it('makes every page available in advanced mode', () => {
    for (const view of ['history', 'schedules', 'presets', 'guide'] as const) {
      expect(isViewAvailable(view, 'advanced')).toBe(true)
    }
  })
})
