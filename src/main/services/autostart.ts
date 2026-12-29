import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { AppError } from '../errors'

export interface AutoStartServiceOptions {
  supported: boolean
  execPath: string
  autostartDir?: string
}

function quoteExecPath(value: string): string {
  return `"${value.replace(/(["\\$`])/g, '\\$1')}"`
}

export class AutoStartService {
  private readonly supported: boolean
  private readonly execPath: string
  private readonly filePath: string

  constructor(options: AutoStartServiceOptions) {
    this.supported = options.supported
    this.execPath = options.execPath
    const configHome = process.env.XDG_CONFIG_HOME || join(homedir(), '.config')
    const directory = options.autostartDir ?? join(configHome, 'autostart')
    this.filePath = join(directory, 'syncra.desktop')
  }

  isSupported(): boolean {
    return this.supported
  }

  isEnabled(): boolean {
    if (!this.supported) return false
    return existsSync(this.filePath)
  }

  setEnabled(enabled: boolean): boolean {
    if (!this.supported) throw new AppError('autostart_unsupported')
    if (!enabled) {
      rmSync(this.filePath, { force: true })
      return false
    }

    mkdirSync(join(this.filePath, '..'), { recursive: true })
    const content = [
      '[Desktop Entry]',
      'Type=Application',
      'Version=1.0',
      'Name=Syncra',
      'Comment=Fast, private file sync and transfer studio',
      `Exec=${quoteExecPath(this.execPath)} --hidden`,
      'Terminal=false',
      'StartupNotify=false',
      'X-GNOME-Autostart-enabled=true',
      '',
    ].join('\n')
    writeFileSync(this.filePath, content, 'utf8')
    return true
  }
}
