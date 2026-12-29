import i18n from '@renderer/i18n'
import { ApiError } from '@renderer/lib/api'

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value
  return `${value.slice(0, maxLength).trimEnd()}…`
}

export function messageForApiError(error: unknown): string {
  if (error instanceof ApiError) {
    const key = `errors.${error.code}`
    const base = i18n.exists(key) ? i18n.t(key) : i18n.t('errors.internal_error')
    if (!error.detail) return base
    return `${base}\n${truncate(error.detail, 280)}`
  }
  if (error instanceof Error) return error.message
  return i18n.t('errors.internal_error')
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}
