import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { ZodType } from 'zod'
import type { Logger } from './logger'

export interface JsonStoreOptions<T> {
  filePath: string
  schema: ZodType<T>
  fallback: () => T
  logger: Logger
  label: string
}

export class JsonStore<T> {
  private readonly filePath: string
  private readonly schema: ZodType<T>
  private readonly fallback: () => T
  private readonly logger: Logger
  private readonly label: string

  constructor(options: JsonStoreOptions<T>) {
    this.filePath = options.filePath
    this.schema = options.schema
    this.fallback = options.fallback
    this.logger = options.logger
    this.label = options.label
  }

  read(): T {
    if (!existsSync(this.filePath)) return this.fallback()
    try {
      const raw = readFileSync(this.filePath, 'utf8')
      const parsed: unknown = JSON.parse(raw)
      const result = this.schema.safeParse(parsed)
      if (!result.success) {
        throw result.error
      }
      return result.data
    } catch (error) {
      this.quarantine(error)
      return this.fallback()
    }
  }

  write(value: T): void {
    mkdirSync(dirname(this.filePath), { recursive: true })
    const temporary = `${this.filePath}.${process.pid}.tmp`
    writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
    renameSync(temporary, this.filePath)
  }

  private quarantine(error: unknown): void {
    const target = `${this.filePath}.corrupt-${Date.now()}`
    try {
      if (existsSync(this.filePath)) renameSync(this.filePath, target)
    } catch (renameError) {
      this.logger.error(`Could not move corrupt ${this.label} file aside`, renameError)
    }
    this.logger.error(`The ${this.label} file was unreadable and has been reset`, error)
  }
}
