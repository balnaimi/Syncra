import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isAppError } from '../../src/main/errors'
import { AutoStartService } from '../../src/main/services/autostart'
import { makeTempDir, removeTempDir } from '../helpers/temp'

let directory = ''
let autostartDir = ''

beforeEach(() => {
  directory = makeTempDir('syncra-autostart-')
  autostartDir = join(directory, 'autostart')
})

afterEach(() => {
  removeTempDir(directory)
})

describe('AutoStartService', () => {
  it('writes a quoted desktop entry and removes it again', () => {
    const service = new AutoStartService({
      supported: true,
      execPath: '/opt/Syncra/Syncra App',
      autostartDir,
    })
    expect(service.isSupported()).toBe(true)
    expect(service.isEnabled()).toBe(false)

    expect(service.setEnabled(true)).toBe(true)
    expect(service.isEnabled()).toBe(true)
    const entryPath = join(autostartDir, 'syncra.desktop')
    const content = readFileSync(entryPath, 'utf8')
    expect(content).toContain('Name=Syncra')
    expect(content).toContain('Exec="/opt/Syncra/Syncra App" --hidden')
    expect(content).toContain('X-GNOME-Autostart-enabled=true')

    expect(service.setEnabled(false)).toBe(false)
    expect(existsSync(entryPath)).toBe(false)
  })

  it('rejects enabling when unsupported', () => {
    const service = new AutoStartService({
      supported: false,
      execPath: '/opt/Syncra/Syncra',
      autostartDir,
    })
    expect(service.isSupported()).toBe(false)
    expect(service.isEnabled()).toBe(false)
    try {
      service.setEnabled(true)
      throw new Error('expected setEnabled to fail')
    } catch (error) {
      expect(isAppError(error)).toBe(true)
      if (isAppError(error)) expect(error.code).toBe('autostart_unsupported')
    }
  })
})
