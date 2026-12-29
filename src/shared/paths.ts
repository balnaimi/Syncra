export interface PathValidationContext {
  platform: string
  homeDir: string
}

export function isRemotePath(value: string): boolean {
  const path = value.trim()
  if (!path) return false
  if (path.startsWith('rsync://')) return true
  if (/^[a-zA-Z]:[\\/]/.test(path)) return false
  const colon = path.indexOf(':')
  if (colon <= 0) return false
  const slash = path.search(/[\\/]/)
  return slash === -1 || colon < slash
}

export function expandTilde(value: string, context: PathValidationContext): string {
  const path = value.trim()
  if (isRemotePath(path)) return path
  if (path !== '~' && !path.startsWith('~/') && !path.startsWith('~\\')) return path
  const home = context.homeDir.replace(/[\\/]+$/, '')
  if (path === '~') return home || path
  const remainder = path.slice(1)
  return `${home}${remainder}`
}

export function isAbsoluteLocalPath(value: string, platform: string): boolean {
  const path = value.trim()
  if (platform === 'win32') {
    return /^[a-zA-Z]:[\\/]/.test(path) || path.startsWith('\\\\') || path.startsWith('//')
  }
  return path.startsWith('/')
}

function resolveSegments(parts: string[], absolute: boolean): string[] {
  const result: string[] = []
  for (const part of parts) {
    if (!part || part === '.') continue
    if (part === '..') {
      const last = result.at(-1)
      if (last && last !== '..') result.pop()
      else if (!absolute) result.push('..')
    } else {
      result.push(part)
    }
  }
  return result
}

export function normalizeForComparison(value: string, platform: string): string {
  const path = value.trim()
  if (isRemotePath(path)) return path

  if (platform === 'win32') {
    const unified = path.replace(/\\/g, '/').toLowerCase()
    if (unified.startsWith('//')) {
      const parts = unified.slice(2).split('/')
      const server = parts[0] ?? ''
      const share = parts[1] ?? ''
      const base = share ? `//${server}/${share}` : `//${server}`
      const tail = resolveSegments(parts.slice(2), true)
      return tail.length > 0 ? `${base}/${tail.join('/')}` : base
    }
    const drive = /^([a-z]:)\/(.*)$/.exec(unified)
    if (drive) {
      const prefix = drive[1] ?? ''
      const rest = drive[2] ?? ''
      const tail = resolveSegments(rest.split('/'), true)
      return tail.length > 0 ? `${prefix}/${tail.join('/')}` : `${prefix}/`
    }
    const tail = resolveSegments(unified.split('/'), false)
    return tail.length > 0 ? tail.join('/') : '.'
  }

  const absolute = path.startsWith('/')
  const tail = resolveSegments(path.split('/'), absolute)
  if (absolute) return tail.length > 0 ? `/${tail.join('/')}` : '/'
  return tail.length > 0 ? tail.join('/') : '.'
}

export function isPathInside(child: string, parent: string, platform: string): boolean {
  const childPath = normalizeForComparison(child, platform)
  const parentPath = normalizeForComparison(parent, platform)
  if (childPath === parentPath) return false
  const prefix = parentPath.endsWith('/') ? parentPath : `${parentPath}/`
  return childPath.startsWith(prefix)
}
