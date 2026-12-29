import { describe, expect, it } from 'vitest'
import { buildTransferArgs, buildVerifyArgs } from '../../src/main/engine/args'
import { createDefaultTransferOptions } from '../../src/shared/defaults'
import type { TransferOptions, TransferRequest } from '../../src/shared/types'

function makeRequest(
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

describe('rsync argument builder', () => {
  it('builds a safe copy command with the option terminator', () => {
    const args = buildTransferArgs(makeRequest())
    expect(args).toContain('-a')
    expect(args).toContain('--partial')
    expect(args).toContain('--no-inc-recursive')
    expect(args).toContain('--info=progress2,stats2')
    expect(args).toContain('--out-format=%i|%n')
    expect(args).toContain('--protect-args')
    expect(args).toContain('--no-motd')
    expect(args).not.toContain('--delete')
    expect(args).not.toContain('--remove-source-files')
    expect(args.slice(-3)).toEqual(['--', '/source', '/destination'])
  })

  it('maps copy, mirror, and move modes', () => {
    expect(buildTransferArgs(makeRequest({ mode: 'mirror' }))).toContain('--delete')
    expect(buildTransferArgs(makeRequest({ mode: 'move' }))).toContain('--remove-source-files')
  })

  it('maps conflict policies', () => {
    expect(buildTransferArgs(makeRequest({ conflict: 'skip' }))).toContain('--ignore-existing')
    expect(buildTransferArgs(makeRequest({ conflict: 'update' }))).toContain('--update')
    const rename = buildTransferArgs(makeRequest({ conflict: 'rename' }))
    expect(rename).toContain('--backup')
    expect(rename).toContain('--suffix=.syncra-backup')
    expect(buildTransferArgs(makeRequest({ conflict: 'overwrite' }))).not.toContain('--backup')
  })

  it('adds integrity and symlink options', () => {
    const args = buildTransferArgs(
      makeRequest({ checksum: true, dryRun: true, followSymlinks: true }),
    )
    expect(args).toContain('--checksum')
    expect(args).toContain('--dry-run')
    expect(args).toContain('-L')
  })

  it('adds compression only for remote endpoints', () => {
    const local = buildTransferArgs(makeRequest({ compress: true }))
    expect(local).not.toContain('-z')
    const remote = buildTransferArgs(
      makeRequest({ compress: true }, 'user@host:/source', '/destination'),
    )
    expect(remote).toContain('-z')
  })

  it('adds bandwidth limits, excludes, and custom ssh commands', () => {
    const args = buildTransferArgs(
      makeRequest({
        bandwidthLimitKbps: 512,
        excludePatterns: ['.cache', '*.tmp'],
        sshCommand: 'ssh -p 2222',
      }),
    )
    expect(args).toContain('--bwlimit=512')
    expect(args).toContain('--exclude=.cache')
    expect(args).toContain('--exclude=*.tmp')
    expect(args).toContain('-e')
    expect(args).toContain('ssh -p 2222')
  })

  it('builds a checksum verification command', () => {
    const args = buildVerifyArgs(makeRequest({ followSymlinks: true }))
    expect(args).toContain('--checksum')
    expect(args).toContain('--dry-run')
    expect(args).toContain('--itemize-changes')
    expect(args).toContain('--info=none')
    expect(args).toContain('-L')
    expect(args).not.toContain('--delete')
    expect(args.slice(-3)).toEqual(['--', '/source', '/destination'])
  })

  it('verifies mirror mode with deletion detection', () => {
    expect(buildVerifyArgs(makeRequest({ mode: 'mirror' }))).toContain('--delete')
  })

  it('passes paths that begin with a dash after the terminator', () => {
    const args = buildTransferArgs(makeRequest({}, '-source', '-destination'))
    expect(args.slice(-3)).toEqual(['--', '-source', '-destination'])
  })
})
