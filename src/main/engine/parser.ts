export interface ParsedProgress {
  percent: number
  bytesTransferred: number
  speedBytesPerSec: number | null
  etaSeconds: number | null
}

export interface ParsedItem {
  itemize: string
  name: string
  isFile: boolean
  isTransferredFile: boolean
  isDeleted: boolean
}

export interface ParsedStats {
  totalFiles: number | null
  regularFilesTransferred: number | null
  totalFileSize: number | null
  totalTransferredFileSize: number | null
}

export interface ParsedVerifyItem {
  itemize: string
  name: string
  isDifference: boolean
}

const SIZE_UNITS: Record<string, number> = {
  '': 1,
  K: 1024,
  M: 1024 ** 2,
  G: 1024 ** 3,
  T: 1024 ** 4,
  P: 1024 ** 5,
}

// rsync 3.5 appends a "B" byte suffix and uses uppercase speed units, while
// older rsync releases (for example 3.2.x on Ubuntu 22.04) print lines such as
// "         32,768   1%    0.00kB/s    0:00:00". Accept both forms.
const PROGRESS_PATTERN =
  /^\s*([\d.,]+)\s*([KMGTP]?)(?:B)?\s+(\d{1,3})%\s+([\d.,]+)\s*([KMGTP]?)B\/s\s+(\d+:\d{2}(?::\d{2})?)/i

export function parseByteValue(value: string, unit = ''): number {
  const normalized = value.replace(/,/g, '')
  const parsed = Number.parseFloat(normalized)
  if (!Number.isFinite(parsed)) return 0
  return parsed * (SIZE_UNITS[unit.toUpperCase()] ?? 1)
}

export function parseEtaToSeconds(value: string): number | null {
  const parts = value.split(':')
  if (parts.length < 2 || parts.length > 3) return null
  let total = 0
  for (const part of parts) {
    const seconds = Number.parseInt(part, 10)
    if (!Number.isFinite(seconds)) return null
    total = total * 60 + seconds
  }
  return total
}

export function parseProgressLine(line: string): ParsedProgress | null {
  const match = PROGRESS_PATTERN.exec(line)
  if (!match) return null
  const bytesToken = match[1] ?? '0'
  const bytesUnit = match[2] ?? ''
  const percent = Number.parseInt(match[3] ?? '0', 10)
  const speedToken = match[4] ?? '0'
  const speedUnit = match[5] ?? ''
  const etaToken = match[6] ?? '0:00'

  if (!Number.isFinite(percent)) return null

  return {
    percent: Math.min(100, Math.max(0, percent)),
    bytesTransferred: parseByteValue(bytesToken, bytesUnit),
    speedBytesPerSec: parseByteValue(speedToken, speedUnit),
    etaSeconds: parseEtaToSeconds(etaToken),
  }
}

export function parseItemizeLine(line: string): ParsedItem | null {
  const separator = line.indexOf('|')
  if (separator <= 0) return null
  const itemize = line.slice(0, separator)
  const name = line.slice(separator + 1).trim()
  if (itemize.length < 2 || !name) return null

  const first = itemize[0] ?? ''
  const second = itemize[1] ?? ''
  const isDeleted = itemize.startsWith('*deleting')
  const isFile = second === 'f'
  const isTransferredFile = isFile && (first === '>' || first === '<' || first === 'c')

  return { itemize, name, isFile, isTransferredFile, isDeleted }
}

export function parseStatsLine(line: string): Partial<ParsedStats> {
  const value = line.trim()
  if (!value) return {}

  const files = /^Number of files:\s*([\d,]+)/.exec(value)
  if (files) {
    return { totalFiles: Number.parseInt((files[1] ?? '0').replace(/,/g, ''), 10) }
  }

  const transferred = /^Number of regular files transferred:\s*([\d,]+)/.exec(value)
  if (transferred) {
    return {
      regularFilesTransferred: Number.parseInt((transferred[1] ?? '0').replace(/,/g, ''), 10),
    }
  }

  const totalSize = /^Total file size:\s*([\d,]+)\s*bytes/.exec(value)
  if (totalSize) {
    return { totalFileSize: Number.parseInt((totalSize[1] ?? '0').replace(/,/g, ''), 10) }
  }

  const transferredSize = /^Total transferred file size:\s*([\d,]+)\s*bytes/.exec(value)
  if (transferredSize) {
    return {
      totalTransferredFileSize: Number.parseInt((transferredSize[1] ?? '0').replace(/,/g, ''), 10),
    }
  }

  return {}
}

export function parseVerifyItemizeLine(line: string): ParsedVerifyItem | null {
  const item = parseItemizeLine(line)
  if (!item) return null
  const itemize = item.itemize
  const first = itemize[0] ?? ''
  const isDeleting = itemize.startsWith('*deleting')
  const isDifference = isDeleting || (first !== '' && first !== '.')
  return { itemize, name: item.name, isDifference }
}

export class LineBuffer {
  private buffer = ''

  push(chunk: string): string[] {
    this.buffer += chunk
    const parts = this.buffer.split(/\r\n|\r|\n/)
    this.buffer = parts.pop() ?? ''
    return parts.filter((part) => part.length > 0)
  }

  flush(): string[] {
    const remainder = this.buffer
    this.buffer = ''
    return remainder.length > 0 ? [remainder] : []
  }
}
