import { z } from 'zod'
import { MAX_HISTORY_ENTRIES } from '../../shared/constants'
import { transferModeSchema } from '../../shared/schemas'
import { type HistoryEntry, TERMINAL_JOB_STATUSES } from '../../shared/types'
import { AppError } from '../errors'
import type { Logger } from './logger'
import { JsonStore } from './store'

const historyEntrySchema = z.object({
  id: z.string().min(1),
  label: z.string().nullable(),
  source: z.string(),
  destination: z.string(),
  mode: transferModeSchema,
  status: z.enum(TERMINAL_JOB_STATUSES),
  filesTransferred: z.number().nonnegative(),
  bytesTransferred: z.number().nonnegative(),
  durationMs: z.number().nonnegative(),
  startedAt: z.number(),
  finishedAt: z.number(),
  scheduled: z.boolean(),
  dryRun: z.boolean(),
  errorCode: z.string().nullable(),
  errorDetail: z.string().nullable(),
})

const historySchema = z.array(historyEntrySchema)

export class HistoryService {
  private readonly store: JsonStore<HistoryEntry[]>
  private readonly logger: Logger

  constructor(filePath: string, logger: Logger) {
    this.logger = logger
    this.store = new JsonStore({
      filePath,
      schema: historySchema,
      fallback: () => [],
      logger,
      label: 'history',
    })
  }

  list(): HistoryEntry[] {
    return this.store.read().slice(0, MAX_HISTORY_ENTRIES)
  }

  add(entry: HistoryEntry): void {
    try {
      const entries = this.store.read()
      entries.unshift(entry)
      this.store.write(entries.slice(0, MAX_HISTORY_ENTRIES))
    } catch (error) {
      this.logger.error('Could not append to history', error)
    }
  }

  clear(): void {
    try {
      this.store.write([])
    } catch (error) {
      this.logger.error('Could not clear history', error)
      throw new AppError('history_clear_failed', { cause: error })
    }
  }
}
