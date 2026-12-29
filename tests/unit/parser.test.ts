import { describe, expect, it } from 'vitest'
import {
  LineBuffer,
  parseByteValue,
  parseEtaToSeconds,
  parseItemizeLine,
  parseProgressLine,
  parseStatsLine,
  parseVerifyItemizeLine,
} from '../../src/main/engine/parser'

describe('rsync output parser', () => {
  it('parses a progress line with bytes, percent, speed, and eta', () => {
    const parsed = parseProgressLine(
      '      3,000,000B  66%   2.97GB/s    0:00:00 (xfr#1, to-chk=3/5)',
    )
    expect(parsed).not.toBeNull()
    expect(parsed?.percent).toBe(66)
    expect(parsed?.bytesTransferred).toBe(3_000_000)
    expect(parsed?.speedBytesPerSec).toBeCloseTo(2.97 * 1024 ** 3, 0)
    expect(parsed?.etaSeconds).toBe(0)
  })

  it('parses the initial zero-byte progress line', () => {
    const parsed = parseProgressLine('         32,768B   0%       0B/s    0:00:00  ')
    expect(parsed?.percent).toBe(0)
    expect(parsed?.bytesTransferred).toBe(32_768)
    expect(parsed?.speedBytesPerSec).toBe(0)
  })

  it('parses legacy progress lines without a byte suffix and with lowercase units', () => {
    const initial = parseProgressLine('         32,768   1%    0.00kB/s    0:00:00  ')
    expect(initial).toMatchObject({
      percent: 1,
      bytesTransferred: 32_768,
      speedBytesPerSec: 0,
      etaSeconds: 0,
    })

    const inProgress = parseProgressLine(
      '      2,326,528  77%    2.00MB/s    0:00:01 (xfr#1, to-chk=0/2)',
    )
    expect(inProgress).toMatchObject({
      percent: 77,
      bytesTransferred: 2_326_528,
      etaSeconds: 1,
    })
    expect(inProgress?.speedBytesPerSec).toBeCloseTo(2 * 1024 ** 2, 0)
  })

  it('does not treat an itemized line as progress', () => {
    expect(parseProgressLine('>f+++++++++|a.bin')).toBeNull()
  })

  it('parses transferred, directory, and deleting itemize lines', () => {
    const file = parseItemizeLine('>f+++++++++|a.bin')
    expect(file).toMatchObject({
      name: 'a.bin',
      isFile: true,
      isTransferredFile: true,
      isDeleted: false,
    })

    const directory = parseItemizeLine('cd+++++++++|sub/')
    expect(directory).toMatchObject({
      name: 'sub/',
      isFile: false,
      isTransferredFile: false,
    })

    const deleted = parseItemizeLine('*deleting  |extra.bin')
    expect(deleted).toMatchObject({
      name: 'extra.bin',
      isDeleted: true,
      isTransferredFile: false,
    })

    expect(parseItemizeLine('not an itemized line')).toBeNull()
  })

  it('parses rsync stats lines', () => {
    expect(parseStatsLine('Number of files: 5 (reg: 3, dir: 2)')).toEqual({ totalFiles: 5 })
    expect(parseStatsLine('Number of regular files transferred: 3')).toEqual({
      regularFilesTransferred: 3,
    })
    expect(parseStatsLine('Total file size: 4,500,006 bytes')).toEqual({
      totalFileSize: 4_500_006,
    })
    expect(parseStatsLine('Total transferred file size: 4,500,006 bytes')).toEqual({
      totalTransferredFileSize: 4_500_006,
    })
  })

  it('distinguishes verified content differences from metadata-only changes', () => {
    expect(parseVerifyItemizeLine('>fcst......|a.bin')?.isDifference).toBe(true)
    expect(parseVerifyItemizeLine('.f..t......|note.txt')?.isDifference).toBe(false)
    expect(parseVerifyItemizeLine('*deleting  |extra.bin')?.isDifference).toBe(true)
    expect(parseVerifyItemizeLine('.d..t......|sub/')?.isDifference).toBe(false)
    expect(parseVerifyItemizeLine('no separator')).toBeNull()
  })

  it('parses byte values and eta strings', () => {
    expect(parseByteValue('3,000,000')).toBe(3_000_000)
    expect(parseByteValue('2.5', 'M')).toBe(2.5 * 1024 ** 2)
    expect(parseEtaToSeconds('0:01:02')).toBe(62)
    expect(parseEtaToSeconds('02:03')).toBe(123)
    expect(parseEtaToSeconds('nope')).toBeNull()
  })

  it('splits carriage-return and newline delimited chunks', () => {
    const buffer = new LineBuffer()
    expect(buffer.push('first\rsecond\nthird')).toEqual(['first', 'second'])
    expect(buffer.push(' part\r\nfourth')).toEqual(['third part'])
    expect(buffer.flush()).toEqual(['fourth'])
  })
})
