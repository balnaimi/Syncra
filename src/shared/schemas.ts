import { z } from 'zod'
import {
  MAX_BANDWIDTH_KBPS,
  MAX_EXCLUDE_PATTERN_LENGTH,
  MAX_LABEL_LENGTH,
  MAX_PRESET_NAME_LENGTH,
  MAX_SCHEDULE_CRON_LENGTH,
  MAX_TRANSFER_EXCLUDES,
  MAX_TRANSFER_PATH_LENGTH,
} from './constants'
import {
  CLOSE_BEHAVIORS,
  CONFLICT_POLICIES,
  LANGUAGES,
  THEMES,
  TRANSFER_MODES,
  UI_MODES,
} from './types'

export const languageSchema = z.enum(LANGUAGES)
export const themeSchema = z.enum(THEMES)
export const closeBehaviorSchema = z.enum(CLOSE_BEHAVIORS)
export const uiModeSchema = z.enum(UI_MODES)
export const transferModeSchema = z.enum(TRANSFER_MODES)
export const conflictPolicySchema = z.enum(CONFLICT_POLICIES)

export const transferOptionsSchema = z.strictObject({
  mode: transferModeSchema,
  conflict: conflictPolicySchema,
  checksum: z.boolean(),
  verifyAfter: z.boolean(),
  dryRun: z.boolean(),
  followSymlinks: z.boolean(),
  compress: z.boolean(),
  bandwidthLimitKbps: z.number().int().min(1).max(MAX_BANDWIDTH_KBPS).nullable(),
  excludePatterns: z.array(z.string().max(MAX_EXCLUDE_PATTERN_LENGTH)).max(MAX_TRANSFER_EXCLUDES),
  sshCommand: z.string().max(400).nullable(),
})

export const transferRequestSchema = z.strictObject({
  source: z.string().max(MAX_TRANSFER_PATH_LENGTH),
  destination: z.string().max(MAX_TRANSFER_PATH_LENGTH),
  options: transferOptionsSchema,
})

export const transferStartSchema = z.strictObject({
  request: transferRequestSchema,
  label: z.string().max(MAX_LABEL_LENGTH).nullable(),
})

export const jobIdSchema = z.string().min(1).max(100)

export const settingsPatchSchema = z.strictObject({
  language: languageSchema.optional(),
  theme: themeSchema.optional(),
  closeBehavior: closeBehaviorSchema.optional(),
  notifications: z.boolean().optional(),
  autoUpdate: z.boolean().optional(),
  uiMode: uiModeSchema.optional(),
})

export const selectPathKindSchema = z.enum(['file', 'directory'])

export const presetSaveSchema = z.strictObject({
  name: z.string().max(MAX_PRESET_NAME_LENGTH),
  request: transferRequestSchema,
})

export const scheduleCreateSchema = z.strictObject({
  label: z.string().max(MAX_LABEL_LENGTH),
  cron: z.string().max(MAX_SCHEDULE_CRON_LENGTH),
  enabled: z.boolean(),
  request: transferRequestSchema,
})

export const scheduleUpdateSchema = z.strictObject({
  id: z.string().min(1).max(100),
  input: scheduleCreateSchema,
})

export const scheduleSetEnabledSchema = z.strictObject({
  id: z.string().min(1).max(100),
  enabled: z.boolean(),
})

export const openExternalSchema = z.string().url().max(2048)

export const autoStartSchema = z.boolean()
