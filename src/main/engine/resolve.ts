import { spawnSync } from 'node:child_process'
import { accessSync, existsSync, constants as fsConstants, statSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { coerce, gte } from 'semver'
import type { EngineSource } from '../../shared/types'

export interface ResolveRsyncOptions {
  platform?: NodeJS.Platform
  resourcesPath?: string
  appPath?: string
  env?: NodeJS.ProcessEnv
}

export interface ResolvedRsync {
  available: boolean
  source: EngineSource
  path: string | null
  version: string | null
  env: NodeJS.ProcessEnv
}

interface Candidate {
  source: Exclude<EngineSource, null>
  path: string
  env: NodeJS.ProcessEnv
}

function isExecutableFile(path: string): boolean {
  try {
    if (!existsSync(path)) return false
    const stats = statSync(path)
    if (!stats.isFile()) return false
    accessSync(path, fsConstants.X_OK)
    return true
  } catch {
    return false
  }
}

function pathExtensions(platform: NodeJS.Platform, env: NodeJS.ProcessEnv): string[] {
  if (platform !== 'win32') return ['']
  const raw = env.PATHEXT ?? '.COM;.EXE;.BAT;.CMD'
  const extensions = raw.split(';').filter(Boolean)
  return ['', ...extensions]
}

export function findExecutableOnPath(
  command: string,
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
): string | null {
  const searchPath = env.PATH ?? env.Path ?? ''
  if (!searchPath) return null
  for (const directory of searchPath.split(delimiter)) {
    if (!directory) continue
    for (const extension of pathExtensions(platform, env)) {
      const candidate = join(directory, `${command}${extension}`)
      if (isExecutableFile(candidate)) return candidate
    }
  }
  return null
}

function withLibraryPath(env: NodeJS.ProcessEnv, libraryDir: string): NodeJS.ProcessEnv {
  const result: NodeJS.ProcessEnv = { ...env, LC_ALL: 'C' }
  const currentLd = env.LD_LIBRARY_PATH ?? ''
  result.LD_LIBRARY_PATH = currentLd ? `${libraryDir}${delimiter}${currentLd}` : libraryDir
  return result
}

function baseEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return { ...env, LC_ALL: 'C' }
}

function readVersion(bin: string, env: NodeJS.ProcessEnv): string | null {
  try {
    const result = spawnSync(bin, ['--version'], {
      env,
      encoding: 'utf8',
      timeout: 4000,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    if (result.status !== 0) return null
    const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`
    const match = /rsync\s+version\s+([^\s]+)/i.exec(output)
    return match?.[1] ?? null
  } catch {
    return null
  }
}

function candidateList(options: ResolveRsyncOptions): Candidate[] {
  const env = options.env ?? process.env
  const platform = options.platform ?? process.platform
  const candidates: Candidate[] = []
  const seen = new Set<string>()

  const add = (
    source: Candidate['source'],
    path: string,
    candidateEnv: NodeJS.ProcessEnv,
  ): void => {
    if (!path || seen.has(path)) return
    seen.add(path)
    candidates.push({ source, path, env: candidateEnv })
  }

  if (env.SYNCRA_RSYNC && isExecutableFile(env.SYNCRA_RSYNC)) {
    add('env', env.SYNCRA_RSYNC, baseEnv(env))
  }

  const bundledDirs = [
    options.resourcesPath ? join(options.resourcesPath, 'rsync') : '',
    options.appPath ? join(options.appPath, 'resources', 'rsync') : '',
  ].filter(Boolean)

  for (const directory of bundledDirs) {
    const bin = join(directory, 'rsync')
    if (isExecutableFile(bin)) {
      const libDir = join(directory, 'lib')
      const candidateEnv = existsSync(libDir) ? withLibraryPath(env, libDir) : baseEnv(env)
      add('bundled', bin, candidateEnv)
    }
  }

  const systemBin = findExecutableOnPath('rsync', env, platform)
  if (systemBin) add('system', systemBin, baseEnv(env))

  return candidates
}

export function resolveRsync(options: ResolveRsyncOptions = {}): ResolvedRsync {
  const env = options.env ?? process.env
  for (const candidate of candidateList(options)) {
    const version = readVersion(candidate.path, candidate.env)
    if (version) {
      return {
        available: true,
        source: candidate.source,
        path: candidate.path,
        version,
        env: candidate.env,
      }
    }
  }
  return {
    available: false,
    source: null,
    path: null,
    version: null,
    env: baseEnv(env),
  }
}

export function isSupportedRsyncVersion(version: string | null): boolean {
  if (!version) return false
  const parsed = coerce(version)
  if (!parsed) return false
  return gte(parsed, '3.1.0')
}
