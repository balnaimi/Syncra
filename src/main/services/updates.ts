import { gt, valid } from 'semver'
import { z } from 'zod'
import {
  RELEASES_URL,
  UPDATE_REPOSITORY_NAME,
  UPDATE_REPOSITORY_OWNER,
} from '../../shared/constants'
import type { UpdateAsset, UpdateCheck, UpdateInfo } from '../../shared/types'
import type { Logger } from './logger'

const releaseAssetSchema = z.object({
  name: z.string(),
  browser_download_url: z.string(),
  size: z.number().nonnegative(),
})

const releaseSchema = z.object({
  tag_name: z.string(),
  name: z.string().nullable().optional(),
  html_url: z.string(),
  published_at: z.string().nullable().optional(),
  body: z.string().nullable().optional(),
  assets: z.array(releaseAssetSchema).optional(),
})

export interface UpdatesServiceOptions {
  currentVersion: string
  logger: Logger
  fetchImpl?: typeof fetch
  timeoutMs?: number
}

const API_URL = `https://api.github.com/repos/${UPDATE_REPOSITORY_OWNER}/${UPDATE_REPOSITORY_NAME}/releases/latest`

function normalizeTag(tag: string): string | null {
  const candidate = tag.trim().replace(/^v/i, '')
  return valid(candidate) ? candidate : null
}

export class UpdatesService {
  private readonly currentVersion: string
  private readonly logger: Logger
  private readonly fetchImpl: typeof fetch
  private readonly timeoutMs: number

  constructor(options: UpdatesServiceOptions) {
    this.currentVersion = options.currentVersion
    this.logger = options.logger
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch
    this.timeoutMs = options.timeoutMs ?? 8000
  }

  async check(): Promise<UpdateCheck> {
    try {
      const response = await this.fetchImpl(API_URL, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': `Syncra/${this.currentVersion}`,
          'X-GitHub-Api-Version': '2022-11-28',
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      })

      if (!response.ok) {
        throw new Error(`GitHub responded with status ${response.status}`)
      }

      const payload: unknown = await response.json()
      const parsed = releaseSchema.safeParse(payload)
      if (!parsed.success) {
        throw new Error('The GitHub release payload was not recognized')
      }

      const release = parsed.data
      const latestVersion = normalizeTag(release.tag_name)
      if (!latestVersion) {
        throw new Error(`Invalid release tag: ${release.tag_name}`)
      }

      const currentIsValid = valid(this.currentVersion) !== null
      const available = currentIsValid ? gt(latestVersion, this.currentVersion) : false
      const assets: UpdateAsset[] = (release.assets ?? []).map((asset) => ({
        name: asset.name,
        url: asset.browser_download_url,
        size: asset.size,
      }))

      const info: UpdateInfo = {
        available,
        currentVersion: this.currentVersion,
        latestVersion,
        title: release.name || release.tag_name,
        notes: release.body ?? '',
        publishedAt: release.published_at ?? null,
        releaseUrl: release.html_url || RELEASES_URL,
        assets,
      }

      return {
        status: available ? 'available' : 'up-to-date',
        info,
        error: null,
      }
    } catch (error) {
      this.logger.warn('Update check failed', error)
      return {
        status: 'error',
        info: null,
        error: error instanceof Error ? error.message : 'Update check failed',
      }
    }
  }
}
