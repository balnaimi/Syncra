import { describe, expect, it } from 'vitest'
import {
  basenameForPath,
  formatBytes,
  formatDuration,
  formatEta,
  formatNumber,
  formatRelativeTime,
  formatSpeed,
  plainTextExcerpt,
} from '../../src/renderer/src/lib/format'

describe('format helpers', () => {
  it('formats byte sizes', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(1024)).toBe('1.0 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB')
  })

  it('formats speed and eta values', () => {
    expect(formatSpeed(null)).toBe('—')
    expect(formatSpeed(0)).toBe('—')
    expect(formatSpeed(1024)).toBe('1.0 KB/s')
    expect(formatEta(65)).toBe('1:05')
    expect(formatEta(3661)).toBe('1:01:01')
    expect(formatEta(null)).toBe('—')
  })

  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0s')
    expect(formatDuration(65_000)).toBe('1m 05s')
    expect(formatDuration(3_665_000)).toBe('1h 01m')
  })

  it('formats numbers and relative times', () => {
    expect(formatNumber(1234, 'en')).toBe('1,234')
    expect(formatRelativeTime(Date.now() + 2 * 3_600_000, 'en')).toContain('2 hours')
    expect(formatRelativeTime(Date.now() - 2 * 3_600_000, 'en')).toContain('2 hours ago')
  })

  it('extracts a path basename for local and remote paths', () => {
    expect(basenameForPath('/home/user/data/')).toBe('data')
    expect(basenameForPath('user@host:/srv/data')).toBe('data')
    expect(basenameForPath('/')).toBe('/')
  })

  it('turns markdown release notes into a readable excerpt', () => {
    const excerpt = plainTextExcerpt('## Changes\n- Added **sync** support\n- Fixed `eta`', 200)
    expect(excerpt).toContain('Changes')
    expect(excerpt).toContain('• Added sync support')
    expect(excerpt).toContain('• Fixed eta')
  })
})
