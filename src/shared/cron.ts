import { Cron } from 'croner'

export interface CronPreview {
  valid: boolean
  nextRuns: number[]
  error: string | null
}

export function validateCronExpression(expression: string): {
  valid: boolean
  message: string | null
} {
  const value = expression.trim()
  if (!value) return { valid: false, message: 'Empty cron expression' }
  const result = Cron.validate(value)
  if (!result.valid) {
    return { valid: false, message: result.message ?? 'Invalid cron expression' }
  }
  return { valid: true, message: null }
}

export function previewCron(expression: string, count = 3, from: Date = new Date()): CronPreview {
  const value = expression.trim()
  const validation = validateCronExpression(value)
  if (!validation.valid) {
    return { valid: false, nextRuns: [], error: validation.message }
  }

  let job: Cron | null = null
  try {
    job = new Cron(value, { paused: true })
    const nextRuns = job.nextRuns(count, from).map((date) => date.getTime())
    return { valid: true, nextRuns, error: null }
  } catch (error) {
    return {
      valid: false,
      nextRuns: [],
      error: error instanceof Error ? error.message : 'Invalid cron expression',
    }
  } finally {
    job?.stop()
  }
}
