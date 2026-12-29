import { describe, expect, it } from 'vitest'
import { createDefaultTransferOptions } from '../../src/shared/defaults'
import { isPathInside, isRemotePath, normalizeForComparison } from '../../src/shared/paths'
import {
  isDestructiveMode,
  isVerifySupported,
  normalizeTransferRequest,
  validateTransferRequest,
} from '../../src/shared/transfers'
import type { TransferOptions, TransferRequest } from '../../src/shared/types'

const context = { platform: 'linux', homeDir: '/home/tester' }

function request(
  options: Partial<TransferOptions> = {},
  source = '/source',
  destination = '/destination',
): TransferRequest {
  return {
    source,
    destination,
    options: { ...createDefaultTransferOptions(), ...options },
  }
}

describe('path helpers', () => {
  it('recognizes remote rsync paths', () => {
    expect(isRemotePath('user@host:/srv/data')).toBe(true)
    expect(isRemotePath('host:relative')).toBe(true)
    expect(isRemotePath('rsync://host/module')).toBe(true)
    expect(isRemotePath('/home/user/data')).toBe(false)
    expect(isRemotePath('C:\\data')).toBe(false)
    expect(isRemotePath('C:/data')).toBe(false)
    expect(isRemotePath('./name:with-colon')).toBe(false)
  })

  it('normalizes trailing separators, dot segments, and case on Windows', () => {
    expect(normalizeForComparison('/home/tester/data/', 'linux')).toBe('/home/tester/data')
    expect(normalizeForComparison('/home/tester/../data/./', 'linux')).toBe('/home/data')
    expect(normalizeForComparison('C:\\Data\\Sub\\', 'win32')).toBe('c:/data/sub')
  })

  it('detects nested paths without matching sibling prefixes', () => {
    expect(isPathInside('/home/tester/data/sub', '/home/tester/data', 'linux')).toBe(true)
    expect(isPathInside('/home/tester/data-backup', '/home/tester/data', 'linux')).toBe(false)
    expect(isPathInside('/home/tester/data', '/home/tester/data', 'linux')).toBe(false)
  })
})

describe('transfer validation', () => {
  it('requires both endpoints and absolute local paths', () => {
    expect(validateTransferRequest(request({}, '', '/dst'), context)?.code).toBe('source_required')
    expect(validateTransferRequest(request({}, '/src', ''), context)?.code).toBe(
      'destination_required',
    )
    expect(validateTransferRequest(request({}, 'relative', '/dst'), context)?.code).toBe(
      'source_not_absolute',
    )
    expect(validateTransferRequest(request({}, '/src', 'relative'), context)?.code).toBe(
      'destination_not_absolute',
    )
    expect(validateTransferRequest(request({}, 'host:/src', 'host:/dst'), context)).toBeNull()
  })

  it('blocks the same path, including trailing slashes and tilde forms', () => {
    expect(validateTransferRequest(request({}, '/data', '/data'), context)?.code).toBe('same_path')
    expect(validateTransferRequest(request({}, '/data/', '/data'), context)?.code).toBe('same_path')
    expect(validateTransferRequest(request({}, '~/docs', '/home/tester/docs'), context)?.code).toBe(
      'same_path',
    )
    expect(validateTransferRequest(request({}, 'host:/data', 'host:/data'), context)?.code).toBe(
      'same_path',
    )
  })

  it('blocks nested local paths in both directions', () => {
    expect(
      validateTransferRequest(request({}, '/home/tester/data', '/home/tester/data/sub'), context)
        ?.code,
    ).toBe('nested_path')
    expect(
      validateTransferRequest(request({}, '/home/tester/data/sub', '/home/tester/data'), context)
        ?.code,
    ).toBe('nested_path')
    expect(
      validateTransferRequest(request({}, '/home/tester/data', '/home/tester/data-copy'), context),
    ).toBeNull()
  })

  it('only allows verification for copy or mirror with overwrite and no preview', () => {
    expect(isVerifySupported(request({ verifyAfter: true }).options)).toBe(true)
    expect(isVerifySupported(request({ verifyAfter: true, mode: 'mirror' }).options)).toBe(true)
    expect(isVerifySupported(request({ verifyAfter: true, mode: 'move' }).options)).toBe(false)
    expect(isVerifySupported(request({ verifyAfter: true, conflict: 'skip' }).options)).toBe(false)
    expect(isVerifySupported(request({ verifyAfter: true, dryRun: true }).options)).toBe(false)
    expect(
      validateTransferRequest(request({ verifyAfter: true, mode: 'move' }), context)?.code,
    ).toBe('verify_unsupported')
    expect(validateTransferRequest(request({ verifyAfter: true }), context)).toBeNull()
  })

  it('validates bandwidth, exclusions, and ssh commands', () => {
    expect(validateTransferRequest(request({ bandwidthLimitKbps: 0 }), context)?.code).toBe(
      'invalid_bandwidth',
    )
    expect(validateTransferRequest(request({ bandwidthLimitKbps: 512 }), context)).toBeNull()
    expect(validateTransferRequest(request({ sshCommand: 'ssh\nrm -rf /' }), context)?.code).toBe(
      'invalid_ssh_command',
    )
    expect(validateTransferRequest(request({ excludePatterns: ['a\nb'] }), context)?.code).toBe(
      'invalid_exclude_pattern',
    )
    expect(
      validateTransferRequest(request({ excludePatterns: ['x'.repeat(1025)] }), context)?.code,
    ).toBe('exclude_too_long')
    expect(
      validateTransferRequest(
        request({ excludePatterns: Array.from({ length: 101 }, (_, index) => `p${index}`) }),
        context,
      )?.code,
    ).toBe('too_many_excludes')
  })

  it('rejects paths longer than the configured limit', () => {
    expect(
      validateTransferRequest(request({}, `/${'a'.repeat(5000)}`, '/dst'), context)?.code,
    ).toBe('source_too_long')
  })

  it('expands tildes and normalizes the request before use', () => {
    const normalized = normalizeTransferRequest(
      {
        source: '  ~/data  ',
        destination: '/backup',
        options: {
          ...createDefaultTransferOptions(),
          excludePatterns: [' .cache ', '', '.cache', '*.tmp'],
          sshCommand: '   ',
        },
      },
      context,
    )
    expect(normalized.source).toBe('/home/tester/data')
    expect(normalized.destination).toBe('/backup')
    expect(normalized.options.excludePatterns).toEqual(['.cache', '*.tmp'])
    expect(normalized.options.sshCommand).toBeNull()
  })

  it('identifies destructive modes', () => {
    expect(isDestructiveMode('mirror')).toBe(true)
    expect(isDestructiveMode('move')).toBe(true)
    expect(isDestructiveMode('copy')).toBe(false)
  })
})
