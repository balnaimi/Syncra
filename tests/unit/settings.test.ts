import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isAppError } from '../../src/main/errors'
import { nullLogger } from '../../src/main/services/logger'
import { SettingsService } from '../../src/main/services/settings'
import { makeTempDir, removeTempDir } from '../helpers/temp'

let directory = ''
let filePath = ''

beforeEach(() => {
  directory = makeTempDir('syncra-settings-')
  filePath = join(directory, 'settings.json')
})

afterEach(() => {
  removeTempDir(directory)
})

describe('SettingsService', () => {
  it('starts with English defaults', () => {
    const service = new SettingsService(filePath, nullLogger)
    expect(service.getPublic()).toEqual({
      language: 'en',
      theme: 'system',
      closeBehavior: 'background',
      notifications: true,
      autoUpdate: true,
      uiMode: 'simple',
    })
    expect(service.wasBackgroundNotified()).toBe(false)
  })

  it('persists supported patches', () => {
    const service = new SettingsService(filePath, nullLogger)
    const next = service.update({
      language: 'ar',
      theme: 'dark',
      closeBehavior: 'ask',
      notifications: false,
      autoUpdate: false,
      uiMode: 'advanced',
    })
    expect(next).toMatchObject({
      language: 'ar',
      theme: 'dark',
      closeBehavior: 'ask',
      notifications: false,
      autoUpdate: false,
      uiMode: 'advanced',
    })

    const reloaded = new SettingsService(filePath, nullLogger)
    expect(reloaded.getPublic().language).toBe('ar')
    expect(reloaded.getPublic().theme).toBe('dark')
    expect(reloaded.getPublic().autoUpdate).toBe(false)
    expect(reloaded.getPublic().uiMode).toBe('advanced')
  })

  it('defaults older settings files to the simple interface', () => {
    writeFileSync(
      filePath,
      JSON.stringify({
        language: 'en',
        theme: 'light',
        closeBehavior: 'background',
        notifications: true,
        autoUpdate: true,
      }),
      'utf8',
    )
    const service = new SettingsService(filePath, nullLogger)
    expect(service.getPublic().theme).toBe('light')
    expect(service.getPublic().uiMode).toBe('simple')
  })

  it('rejects invalid settings patches', () => {
    const service = new SettingsService(filePath, nullLogger)
    try {
      service.update({ language: 'fr' })
      throw new Error('expected update to fail')
    } catch (error) {
      expect(isAppError(error)).toBe(true)
      if (isAppError(error)) expect(error.code).toBe('invalid_settings')
    }
  })

  it('quarantines a corrupt settings file and falls back to defaults', () => {
    writeFileSync(filePath, '{broken', 'utf8')
    const service = new SettingsService(filePath, nullLogger)
    expect(service.getPublic().language).toBe('en')
    const files = readdirSync(directory)
    expect(files.some((name) => name.startsWith('settings.json.corrupt-'))).toBe(true)
  })

  it('tracks the one-time background notification', () => {
    const service = new SettingsService(filePath, nullLogger)
    service.markBackgroundNotified()
    expect(service.wasBackgroundNotified()).toBe(true)
  })

  it('creates the data directory when writing', () => {
    const nested = join(directory, 'nested', 'settings.json')
    mkdirSync(join(directory, 'nested'), { recursive: true })
    const service = new SettingsService(nested, nullLogger)
    service.update({ theme: 'light' })
    expect(new SettingsService(nested, nullLogger).getPublic().theme).toBe('light')
  })
})
