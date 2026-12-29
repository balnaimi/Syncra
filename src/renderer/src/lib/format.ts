const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'] as const

export function localeFor(language: string): string {
  return language === 'ar' ? 'ar' : 'en-GB'
}

export function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0 B'
  const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), SIZE_UNITS.length - 1)
  const unit = SIZE_UNITS[index] ?? 'B'
  const amount = value / 1024 ** index
  const digits = index === 0 || amount >= 100 ? 0 : 1
  return `${amount.toFixed(digits)} ${unit}`
}

export function formatSpeed(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value <= 0) return '—'
  return `${formatBytes(value)}/s`
}

export function formatEta(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '—'
  const total = Math.floor(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const remaining = total % 60
  const pad = (part: number): string => String(part).padStart(2, '0')
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(remaining)}` : `${minutes}:${pad(remaining)}`
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '—'
  const total = Math.floor(ms / 1000)
  if (total < 1) return '0s'
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const pad = (part: number): string => String(part).padStart(2, '0')
  if (hours > 0) return `${hours}h ${pad(minutes)}m`
  if (minutes > 0) return `${minutes}m ${pad(seconds)}s`
  return `${seconds}s`
}

export function formatNumber(value: number, language: string): string {
  return new Intl.NumberFormat(localeFor(language)).format(value)
}

export function formatDateTime(timestamp: number, language: string): string {
  try {
    return new Intl.DateTimeFormat(localeFor(language), {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(timestamp))
  } catch {
    return new Date(timestamp).toLocaleString()
  }
}

export function formatDate(timestamp: number, language: string): string {
  try {
    return new Intl.DateTimeFormat(localeFor(language), { dateStyle: 'medium' }).format(
      new Date(timestamp),
    )
  } catch {
    return new Date(timestamp).toLocaleDateString()
  }
}

export function formatTime(timestamp: number, language: string): string {
  try {
    return new Intl.DateTimeFormat(localeFor(language), { timeStyle: 'short' }).format(
      new Date(timestamp),
    )
  } catch {
    return new Date(timestamp).toLocaleTimeString()
  }
}

export function formatRelativeTime(timestamp: number, language: string): string {
  const difference = timestamp - Date.now()
  const absolute = Math.abs(difference)
  const formatter = new Intl.RelativeTimeFormat(localeFor(language), { numeric: 'auto' })

  if (absolute < 1000) return formatter.format(0, 'second')

  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31_557_600_000],
    ['month', 2_629_800_000],
    ['week', 604_800_000],
    ['day', 86_400_000],
    ['hour', 3_600_000],
    ['minute', 60_000],
    ['second', 1000],
  ]

  for (const [unit, size] of units) {
    if (absolute >= size || unit === 'second') {
      return formatter.format(Math.round(difference / size), unit)
    }
  }
  return formatter.format(0, 'second')
}

export function plainTextExcerpt(markdown: string, maxLength = 600): string {
  const text = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength).trimEnd()}…`
}

export function basenameForPath(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, '')
  if (!trimmed) return path
  const separator = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
  const colon = trimmed.lastIndexOf(':')
  const start = colon > separator ? colon + 1 : separator + 1
  return trimmed.slice(start) || trimmed
}
