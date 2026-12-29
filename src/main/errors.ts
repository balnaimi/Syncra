export interface AppErrorOptions {
  detail?: string | null
  params?: Record<string, string | number>
  cause?: unknown
}

export class AppError extends Error {
  readonly code: string
  readonly detail: string | null
  readonly params?: Record<string, string | number>

  constructor(code: string, options: AppErrorOptions = {}) {
    super(code, options.cause === undefined ? undefined : { cause: options.cause })
    this.name = 'AppError'
    this.code = code
    this.detail = options.detail ?? null
    this.params = options.params
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError
}
