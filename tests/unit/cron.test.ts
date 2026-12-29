import { describe, expect, it } from 'vitest'
import { previewCron, validateCronExpression } from '../../src/shared/cron'

describe('cron helpers', () => {
  it('validates expressions', () => {
    expect(validateCronExpression('0 2 * * *').valid).toBe(true)
    expect(validateCronExpression('*/15 * * * *').valid).toBe(true)
    expect(validateCronExpression('not a cron').valid).toBe(false)
    expect(validateCronExpression('').valid).toBe(false)
  })

  it('previews the next runs in ascending order', () => {
    const from = new Date('2026-01-01T00:00:00Z')
    const preview = previewCron('0 2 * * *', 3, from)
    expect(preview.valid).toBe(true)
    expect(preview.nextRuns).toHaveLength(3)
    expect(preview.nextRuns.every((time) => time > from.getTime())).toBe(true)
    expect(preview.nextRuns[1]).toBeGreaterThan(preview.nextRuns[0] ?? 0)
    expect(preview.nextRuns[2]).toBeGreaterThan(preview.nextRuns[1] ?? 0)
  })

  it('returns an error for invalid expressions', () => {
    const preview = previewCron('nope')
    expect(preview.valid).toBe(false)
    expect(preview.nextRuns).toEqual([])
    expect(preview.error).toBeTruthy()
  })
})
