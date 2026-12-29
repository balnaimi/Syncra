import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { MAX_PRESETS } from '../../shared/constants'
import { transferRequestSchema } from '../../shared/schemas'
import type { Preset, PresetSaveInput, PresetSaveResult } from '../../shared/types'
import { AppError } from '../errors'
import type { Logger } from './logger'
import { JsonStore } from './store'

const presetSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  request: transferRequestSchema,
  createdAt: z.number(),
  updatedAt: z.number(),
})

const presetsSchema = z.array(presetSchema)

export interface PresetsServiceOptions {
  now?: () => number
  idFactory?: () => string
}

export class PresetsService {
  private readonly store: JsonStore<Preset[]>
  private readonly logger: Logger
  private readonly now: () => number
  private readonly idFactory: () => string

  constructor(filePath: string, logger: Logger, options: PresetsServiceOptions = {}) {
    this.logger = logger
    this.now = options.now ?? Date.now
    this.idFactory = options.idFactory ?? randomUUID
    this.store = new JsonStore({
      filePath,
      schema: presetsSchema,
      fallback: () => [],
      logger,
      label: 'presets',
    })
  }

  list(): Preset[] {
    return [...this.store.read()].sort((a, b) => b.updatedAt - a.updatedAt)
  }

  save(input: PresetSaveInput): PresetSaveResult {
    const name = input.name.trim()
    if (!name) throw new AppError('preset_name_required')

    const presets = this.store.read()
    const existing = presets.find((preset) => preset.name.toLowerCase() === name.toLowerCase())
    const timestamp = this.now()

    if (existing) {
      existing.name = name
      existing.request = input.request
      existing.updatedAt = timestamp
      this.persist(presets)
      return { preset: existing, updated: true }
    }

    if (presets.length >= MAX_PRESETS) {
      throw new AppError('preset_limit', { params: { limit: MAX_PRESETS } })
    }

    const preset: Preset = {
      id: this.idFactory(),
      name,
      request: input.request,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    presets.unshift(preset)
    this.persist(presets)
    return { preset, updated: false }
  }

  remove(id: string): void {
    const presets = this.store.read()
    const index = presets.findIndex((preset) => preset.id === id)
    if (index === -1) throw new AppError('preset_not_found')
    presets.splice(index, 1)
    this.persist(presets)
  }

  private persist(presets: Preset[]): void {
    try {
      this.store.write(presets)
    } catch (error) {
      this.logger.error('Could not save presets', error)
      throw new AppError('presets_save_failed', { cause: error })
    }
  }
}
