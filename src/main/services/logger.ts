import { appendFileSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs'
import { dirname } from 'node:path'

export interface Logger {
  info(message: string): void
  warn(message: string, error?: unknown): void
  error(message: string, error?: unknown): void
}

export const nullLogger: Logger = {
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
}

function describeError(error: unknown): string {
  if (error instanceof Error) return error.stack ?? `${error.name}: ${error.message}`
  if (typeof error === 'string') return error
  try {
    return JSON.stringify(error)
  } catch {
    return String(error)
  }
}

export interface FileLoggerOptions {
  mirrorToConsole?: boolean
  maxBytes?: number
}

const DEFAULT_MAX_BYTES = 2 * 1024 * 1024

export function createFileLogger(filePath: string, options: FileLoggerOptions = {}): Logger {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES
  const mirror = options.mirrorToConsole ?? false

  const write = (level: string, message: string, error?: unknown): void => {
    const line = `${new Date().toISOString()} [${level}] ${message}${
      error === undefined ? '' : `\n${describeError(error)}`
    }`
    if (mirror) {
      if (level === 'ERROR') console.error(`[syncra] ${line}`)
      else if (level === 'WARN') console.warn(`[syncra] ${line}`)
      else console.log(`[syncra] ${line}`)
    }
    try {
      mkdirSync(dirname(filePath), { recursive: true })
      if (existsSync(filePath) && statSync(filePath).size > maxBytes) {
        try {
          renameSync(filePath, `${filePath}.1`)
        } catch {
          // If rotation fails, keep writing to the existing file.
        }
      }
      appendFileSync(filePath, `${line}\n`, 'utf8')
    } catch {
      // Logging must never take down the application.
    }
  }

  return {
    info: (message) => write('INFO', message),
    warn: (message, error) => write('WARN', message, error),
    error: (message, error) => write('ERROR', message, error),
  }
}
