import { randomUUID } from 'node:crypto'
import { Cron } from 'croner'
import { z } from 'zod'
import { MAX_LABEL_LENGTH, MAX_SCHEDULE_CRON_LENGTH } from '../../shared/constants'
import { validateCronExpression } from '../../shared/cron'
import { transferRequestSchema } from '../../shared/schemas'
import type { JobSnapshot, Schedule, ScheduleInput, ScheduleView } from '../../shared/types'
import { AppError } from '../errors'
import type { Logger } from './logger'
import { JsonStore } from './store'

const scheduleSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  cron: z.string(),
  enabled: z.boolean(),
  request: transferRequestSchema,
  createdAt: z.number(),
})

const schedulesSchema = z.array(scheduleSchema)

export interface SchedulerServiceOptions {
  filePath: string
  logger: Logger
  onRun: (schedule: Schedule) => JobSnapshot
  onChanged?: (schedules: ScheduleView[]) => void
  onRunError?: (schedule: Schedule, error: unknown) => void
  now?: () => number
  idFactory?: () => string
}

export class SchedulerService {
  private readonly store: JsonStore<Schedule[]>
  private readonly logger: Logger
  private readonly onRun: (schedule: Schedule) => JobSnapshot
  private readonly onChanged?: (schedules: ScheduleView[]) => void
  private readonly onRunError?: (schedule: Schedule, error: unknown) => void
  private readonly now: () => number
  private readonly idFactory: () => string
  private readonly cronJobs = new Map<string, Cron>()
  private schedules: Schedule[]

  constructor(options: SchedulerServiceOptions) {
    this.logger = options.logger
    this.onRun = options.onRun
    this.onChanged = options.onChanged
    this.onRunError = options.onRunError
    this.now = options.now ?? Date.now
    this.idFactory = options.idFactory ?? randomUUID
    this.store = new JsonStore({
      filePath: options.filePath,
      schema: schedulesSchema,
      fallback: () => [],
      logger: options.logger,
      label: 'schedules',
    })
    this.schedules = this.store.read()
    for (const schedule of this.schedules) this.arm(schedule)
  }

  list(): ScheduleView[] {
    return this.schedules.map((schedule) => this.toView(schedule))
  }

  create(input: ScheduleInput): ScheduleView {
    const validated = this.validateInput(input)
    const schedule: Schedule = {
      id: this.idFactory(),
      label: validated.label,
      cron: validated.cron,
      enabled: input.enabled,
      request: input.request,
      createdAt: this.now(),
    }

    const next = [...this.schedules, schedule]
    this.persist(next)
    this.schedules = next
    this.arm(schedule)
    this.emitChanged()
    return this.toView(schedule)
  }

  update(id: string, input: ScheduleInput): ScheduleView {
    const index = this.schedules.findIndex((schedule) => schedule.id === id)
    if (index === -1) throw new AppError('schedule_not_found')

    const current = this.schedules[index]
    if (!current) throw new AppError('schedule_not_found')
    const validated = this.validateInput(input)
    const updated: Schedule = {
      ...current,
      label: validated.label,
      cron: validated.cron,
      enabled: input.enabled,
      request: input.request,
    }

    const next = [...this.schedules]
    next[index] = updated
    this.persist(next)
    this.disarm(id)
    this.schedules = next
    this.arm(updated)
    this.emitChanged()
    return this.toView(updated)
  }

  remove(id: string): void {
    const index = this.schedules.findIndex((schedule) => schedule.id === id)
    if (index === -1) throw new AppError('schedule_not_found')

    const next = this.schedules.filter((schedule) => schedule.id !== id)
    this.persist(next)
    this.disarm(id)
    this.schedules = next
    this.emitChanged()
  }

  setEnabled(id: string, enabled: boolean): ScheduleView[] {
    const index = this.schedules.findIndex((schedule) => schedule.id === id)
    if (index === -1) throw new AppError('schedule_not_found')

    const current = this.schedules[index]
    if (!current) throw new AppError('schedule_not_found')
    const updated: Schedule = { ...current, enabled }
    const next = [...this.schedules]
    next[index] = updated
    this.persist(next)
    this.disarm(id)
    this.schedules = next
    if (enabled) this.arm(updated)
    this.emitChanged()
    return this.schedules.map((schedule) => this.toView(schedule))
  }

  runNow(id: string): JobSnapshot {
    const schedule = this.schedules.find((item) => item.id === id)
    if (!schedule) throw new AppError('schedule_not_found')
    return this.onRun(schedule)
  }

  dispose(): void {
    for (const job of this.cronJobs.values()) job.stop()
    this.cronJobs.clear()
  }

  private validateInput(input: ScheduleInput): { label: string; cron: string } {
    const label = input.label.trim()
    if (!label) throw new AppError('schedule_label_required')
    if (label.length > MAX_LABEL_LENGTH) throw new AppError('schedule_label_too_long')

    const cron = input.cron.trim()
    if (!cron) throw new AppError('cron_required')
    if (cron.length > MAX_SCHEDULE_CRON_LENGTH) throw new AppError('cron_too_long')
    const validation = validateCronExpression(cron)
    if (!validation.valid) {
      throw new AppError('cron_invalid', { detail: validation.message })
    }
    return { label, cron }
  }

  private toView(schedule: Schedule): ScheduleView {
    const job = this.cronJobs.get(schedule.id)
    const nextRunAt = schedule.enabled && job ? (job.nextRun()?.getTime() ?? null) : null
    return { ...schedule, nextRunAt }
  }

  private arm(schedule: Schedule): void {
    this.disarm(schedule.id)
    if (!schedule.enabled) return
    const validation = validateCronExpression(schedule.cron)
    if (!validation.valid) {
      this.logger.warn(
        `Skipping schedule "${schedule.label}": ${validation.message ?? 'invalid cron'}`,
      )
      return
    }
    try {
      const job = new Cron(schedule.cron, () => this.handleTick(schedule))
      this.cronJobs.set(schedule.id, job)
    } catch (error) {
      this.logger.error(`Could not arm schedule "${schedule.label}"`, error)
    }
  }

  private disarm(id: string): void {
    const job = this.cronJobs.get(id)
    if (!job) return
    job.stop()
    this.cronJobs.delete(id)
  }

  private handleTick(schedule: Schedule): void {
    try {
      this.onRun(schedule)
    } catch (error) {
      this.logger.error(`Scheduled transfer "${schedule.label}" could not start`, error)
      this.onRunError?.(schedule, error)
    }
    this.emitChanged()
  }

  private persist(schedules: Schedule[]): void {
    try {
      this.store.write(schedules)
    } catch (error) {
      this.logger.error('Could not save schedules', error)
      throw new AppError('schedules_save_failed', { cause: error })
    }
  }

  private emitChanged(): void {
    this.onChanged?.(this.list())
  }
}
