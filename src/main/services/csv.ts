export function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function toCsv(headers: string[], rows: string[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvField).join(','))
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

export function isoDate(timestamp: number): string {
  return new Date(timestamp).toISOString()
}
