import { readdirSync, readFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  CONFLICT_POLICIES,
  JOB_STATUSES,
  LANGUAGES,
  THEMES,
  TRANSFER_MODES,
  UI_MODES,
} from '../../src/shared/types'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const en = JSON.parse(readFileSync(join(repoRoot, 'locales', 'en.json'), 'utf8')) as Record<
  string,
  unknown
>
const ar = JSON.parse(readFileSync(join(repoRoot, 'locales', 'ar.json'), 'utf8')) as Record<
  string,
  unknown
>
const siteEn = JSON.parse(
  readFileSync(join(repoRoot, 'site/src/locales/en.json'), 'utf8'),
) as Record<string, unknown>
const siteAr = JSON.parse(
  readFileSync(join(repoRoot, 'site/src/locales/ar.json'), 'utf8'),
) as Record<string, unknown>

function flatten(value: Record<string, unknown>, prefix = ''): Map<string, string> {
  const result = new Map<string, string>()
  for (const [key, entry] of Object.entries(value)) {
    const fullKey = prefix ? `${prefix}.${key}` : key
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      for (const [childKey, childValue] of flatten(entry as Record<string, unknown>, fullKey)) {
        result.set(childKey, childValue)
      }
    } else {
      result.set(fullKey, String(entry))
    }
  }
  return result
}

const enKeys = flatten(en)
const arKeys = flatten(ar)
const siteEnKeys = flatten(siteEn)
const siteArKeys = flatten(siteAr)
const arabicPattern = /[\u0600-\u06FF]/
const pluralSuffix = /_(zero|one|two|few|many|other)$/

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{\{\s*([\w]+)\s*\}\}/g)].map((match) => match[1] ?? '').sort()
}

function walk(directory: string, visitor: (file: string) => void, skip: Set<string>): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue
    const fullPath = join(directory, entry.name)
    if (entry.isDirectory()) walk(fullPath, visitor, skip)
    else visitor(fullPath)
  }
}

function sourceFiles(directory: string): string[] {
  const files: string[] = []
  walk(
    directory,
    (file) => {
      if (['.ts', '.tsx'].includes(extname(file))) files.push(file)
    },
    new Set(['node_modules', 'dist', 'out', 'release', '.git']),
  )
  return files
}

describe('translation catalog', () => {
  it('contains every English key in the Arabic catalog', () => {
    const missing = [...enKeys.keys()].filter((key) => !arKeys.has(key))
    expect(missing).toEqual([])
  })

  it('only adds plural variants to the Arabic catalog', () => {
    const extra = [...arKeys.keys()].filter((key) => !enKeys.has(key))
    const invalid = extra.filter((key) => {
      if (!pluralSuffix.test(key)) return true
      const base = key.replace(pluralSuffix, '')
      return !(enKeys.has(`${base}_one`) || enKeys.has(`${base}_other`) || enKeys.has(base))
    })
    expect(invalid).toEqual([])
  })

  it('keeps Arabic script out of the English catalog', () => {
    const offending = [...enKeys.entries()]
      .filter(([, value]) => arabicPattern.test(value))
      .map(([key]) => key)
    expect(offending).toEqual([])
  })

  it('keeps interpolation placeholders aligned for non-plural keys', () => {
    const mismatched: string[] = []
    for (const [key, value] of enKeys) {
      if (pluralSuffix.test(key)) continue
      const translated = arKeys.get(key)
      if (translated === undefined) continue
      if (placeholders(value).join(',') !== placeholders(translated).join(',')) {
        mismatched.push(key)
      }
    }
    expect(mismatched).toEqual([])
  })

  it('has a translation for every static key referenced in source', () => {
    const missing = new Set<string>()
    for (const file of sourceFiles(join(repoRoot, 'src'))) {
      const source = readFileSync(file, 'utf8')
      const pattern = /\bt\(\s*['"]([^'"]+)['"]/g
      for (const match of source.matchAll(pattern)) {
        const key = match[1]
        if (!key) continue
        const exists = enKeys.has(key) || enKeys.has(`${key}_one`) || enKeys.has(`${key}_other`)
        if (!exists) missing.add(`${file}: ${key}`)
      }
    }
    expect([...missing]).toEqual([])
  })

  it('has translations for dynamic key families', () => {
    const dynamicKeys: string[] = []
    for (const status of JOB_STATUSES) dynamicKeys.push(`status.${status}`)
    for (const mode of TRANSFER_MODES) {
      dynamicKeys.push(`transfer.modes.${mode}`)
      dynamicKeys.push(`transfer.modeHints.${mode}`)
    }
    for (const conflict of CONFLICT_POLICIES) {
      dynamicKeys.push(`transfer.conflicts.${conflict}`)
      dynamicKeys.push(`transfer.conflictHints.${conflict}`)
    }
    for (const option of ['checksum', 'verifyAfter', 'dryRun', 'followSymlinks', 'compress']) {
      dynamicKeys.push(`transfer.options.${option}`)
      dynamicKeys.push(`transfer.optionHints.${option}`)
    }
    for (const theme of THEMES) dynamicKeys.push(`theme.${theme}`)
    for (const uiMode of UI_MODES) dynamicKeys.push(`uiMode.${uiMode}`)
    for (const language of LANGUAGES) {
      dynamicKeys.push(`languages.${language === 'ar' ? 'arabic' : 'english'}`)
    }
    for (const quick of ['hourly', 'daily', 'weekly', 'monthly']) {
      dynamicKeys.push(`scheduleDialog.quick.${quick}`)
    }
    for (const source of ['env', 'bundled', 'system']) {
      dynamicKeys.push(`settings.engineSources.${source}`)
    }
    for (const view of [
      'transfer',
      'activity',
      'history',
      'schedules',
      'presets',
      'guide',
      'settings',
    ]) {
      dynamicKeys.push(`navigation.${view}`)
    }
    for (const group of ['workspace', 'automation', 'help', 'system']) {
      dynamicKeys.push(`navigation.${group}`)
    }
    for (const group of ['navigation', 'actions']) {
      dynamicKeys.push(`commandPalette.${group}`)
    }
    for (const status of ['completed', 'failed', 'canceled']) {
      dynamicKeys.push(`notifications.transfer.${status}.title`)
    }
    for (const column of [
      'startedAt',
      'finishedAt',
      'status',
      'label',
      'source',
      'destination',
      'mode',
      'files',
      'bytes',
      'durationMs',
      'scheduled',
      'dryRun',
      'errorCode',
      'errorDetail',
    ]) {
      dynamicKeys.push(`history.csv.${column}`)
    }
    const missing = dynamicKeys.filter((key) => !enKeys.has(key))
    expect(missing).toEqual([])
  })

  it('has an error message for every error code literal in source', () => {
    const codes = new Set<string>()
    for (const file of sourceFiles(join(repoRoot, 'src'))) {
      const source = readFileSync(file, 'utf8')
      for (const match of source.matchAll(/\bcode:\s*['"]([a-z0-9_]+)['"]/g)) {
        if (match[1]) codes.add(match[1])
      }
      for (const match of source.matchAll(/new AppError\(\s*['"]([a-z0-9_]+)['"]/g)) {
        if (match[1]) codes.add(match[1])
      }
    }
    const missing = [...codes].filter((code) => !enKeys.has(`errors.${code}`))
    expect(missing).toEqual([])
  })

  describe('site catalog', () => {
    it('contains every English key in the Arabic catalog', () => {
      const missing = [...siteEnKeys.keys()].filter((key) => !siteArKeys.has(key))
      expect(missing).toEqual([])
    })

    it('keeps interpolation placeholders aligned', () => {
      const mismatched: string[] = []
      for (const [key, value] of siteEnKeys) {
        const translated = siteArKeys.get(key)
        if (translated === undefined) continue
        if (placeholders(value).join(',') !== placeholders(translated).join(',')) {
          mismatched.push(key)
        }
      }
      expect(mismatched).toEqual([])
    })

    it('has a translation for every static key referenced in the site source', () => {
      const missing = new Set<string>()
      for (const file of sourceFiles(join(repoRoot, 'site/src'))) {
        const source = readFileSync(file, 'utf8')
        const pattern = /\bt\(\s*['"]([^'"]+)['"]/g
        for (const match of source.matchAll(pattern)) {
          const key = match[1]
          if (!key) continue
          if (!siteEnKeys.has(key)) missing.add(`${file}: ${key}`)
        }
      }
      expect([...missing]).toEqual([])
    })

    it('keeps Arabic script out of the English catalog', () => {
      const offending = [...siteEnKeys.entries()]
        .filter(([, value]) => arabicPattern.test(value))
        .map(([key]) => key)
      expect(offending).toEqual([])
    })
  })

  it('keeps Arabic only in translation files and removes old project references', () => {
    const skip = new Set([
      '.git',
      'node_modules',
      '.cache',
      'out',
      'release',
      'dist',
      'coverage',
      'test-results',
      'playwright-report',
    ])
    const textExtensions = new Set([
      '.ts',
      '.tsx',
      '.js',
      '.mjs',
      '.cjs',
      '.json',
      '.md',
      '.yml',
      '.yaml',
      '.html',
      '.css',
      '.sh',
      '.svg',
      '.txt',
      '.toml',
    ])
    const forbidden = ['na' + 'qal', 'maj' + 'lis7', 'git.maj' + 'lis7.net']
    const offenses: string[] = []

    walk(
      repoRoot,
      (file) => {
        if (basename(file) === 'ar.json') return
        if (basename(file) === 'package-lock.json') return
        if (!textExtensions.has(extname(file))) return
        const source = readFileSync(file, 'utf8')
        if (arabicPattern.test(source)) offenses.push(`${file}: Arabic text outside locales`)
        const lower = source.toLowerCase()
        for (const forbiddenValue of forbidden) {
          if (lower.includes(forbiddenValue)) {
            offenses.push(`${file}: contains a reference to the old project`)
          }
        }
      },
      skip,
    )

    expect(offenses).toEqual([])
  })
})
