import { createHash, randomUUID } from 'node:crypto'
import { constants as fsConstants } from 'node:fs'
import { access, chmod, type FileHandle, open, realpath, rename, rm, stat } from 'node:fs/promises'
import { dirname, isAbsolute, join } from 'node:path'
import { gt, valid } from 'semver'
import { z } from 'zod'
import {
  RELEASES_URL,
  UPDATE_CHECKSUMS_ASSET,
  UPDATE_CHECKSUMS_SIGNATURE_ASSET,
  UPDATE_REPOSITORY_NAME,
  UPDATE_REPOSITORY_OWNER,
} from '../../shared/constants'
import type { UpdateAsset, UpdateCheck, UpdateInfo, UpdateInstallResult } from '../../shared/types'
import { AppError } from '../errors'
import type { Logger } from './logger'
import {
  type VerifySignedChecksums,
  verifySignedChecksums as verifySignedChecksumsWithSigstore,
} from './update-verifier'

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
  platform?: NodeJS.Platform
  isPackaged?: boolean
  appImagePath?: string | null
  arch?: string
  verifySignedChecksums?: VerifySignedChecksums
}

const API_URL = `https://api.github.com/repos/${UPDATE_REPOSITORY_OWNER}/${UPDATE_REPOSITORY_NAME}/releases/latest`
const CHECKSUMS_TIMEOUT_MS = 20_000
const DOWNLOAD_TIMEOUT_MS = 30 * 60_000

function normalizeTag(tag: string): string | null {
  const candidate = tag.trim().replace(/^v/i, '')
  return valid(candidate) ? candidate : null
}

function errorMessage(error: unknown): string | null {
  if (error instanceof Error) return error.message.slice(0, 2000)
  return null
}

export class UpdatesService {
  private readonly currentVersion: string
  private readonly logger: Logger
  private readonly fetchImpl: typeof fetch
  private readonly timeoutMs: number
  private readonly platform: NodeJS.Platform
  private readonly isPackaged: boolean
  private readonly appImagePath: string | null
  private readonly arch: string
  private readonly verifySignedChecksums: VerifySignedChecksums
  private installedVersion: string | null = null

  constructor(options: UpdatesServiceOptions) {
    this.currentVersion = options.currentVersion
    this.logger = options.logger
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch
    this.timeoutMs = options.timeoutMs ?? 8000
    this.platform = options.platform ?? process.platform
    this.isPackaged = options.isPackaged ?? false
    this.appImagePath = options.appImagePath ?? null
    this.arch = options.arch ?? process.arch
    this.verifySignedChecksums = options.verifySignedChecksums ?? verifySignedChecksumsWithSigstore
  }

  isInstallSupported(): boolean {
    return (
      this.platform === 'linux' &&
      this.isPackaged &&
      this.appImagePath !== null &&
      isAbsolute(this.appImagePath)
    )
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
        tagName: release.tag_name.trim(),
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

  /**
   * Downloads, verifies, and atomically replaces the running AppImage.
   *
   * The SHA256SUMS asset must carry a valid Sigstore signature from the
   * release workflow for the selected tag.  Only after that proof succeeds do
   * we download the AppImage and compare it with the signed digest.
   */
  async installUpdate(): Promise<UpdateInstallResult> {
    if (!this.isInstallSupported()) throw new AppError('update_unsupported')

    const check = await this.check()
    if (check.status === 'error') {
      throw new AppError('update_download_failed', { detail: check.error ?? undefined })
    }
    if (check.status !== 'available' || !check.info) {
      return { status: 'up-to-date', version: check.info?.currentVersion ?? this.currentVersion }
    }

    const info = check.info
    if (this.installedVersion === info.latestVersion) {
      return { status: 'installed', version: info.latestVersion }
    }

    try {
      await this.installVerifiedRelease(info)
      this.installedVersion = info.latestVersion
      this.logger.info(`Installed update ${info.latestVersion}`)
      return { status: 'installed', version: info.latestVersion }
    } catch (error) {
      const code = error instanceof AppError ? error.code : 'update_install_failed'
      this.logger.warn(`Update install failed: ${code}`, error)
      if (error instanceof AppError) throw error
      throw new AppError('update_install_failed', { detail: errorMessage(error) })
    }
  }

  private async installVerifiedRelease(info: UpdateInfo): Promise<void> {
    const assets = this.resolveReleaseAssets(info)
    const checksums = await this.fetchText(
      assets.checksums.url,
      UPDATE_CHECKSUMS_ASSET,
      CHECKSUMS_TIMEOUT_MS,
    )
    const signatureBundle = await this.fetchText(
      assets.signature.url,
      UPDATE_CHECKSUMS_SIGNATURE_ASSET,
      CHECKSUMS_TIMEOUT_MS,
    )
    const signedDigests = await this.verifySignedChecksums({
      checksums,
      signatureBundle,
      tagName: info.tagName,
    })

    const expectedDigest = signedDigests.get(assets.appImage.name)
    if (!expectedDigest) {
      throw new AppError('update_asset_missing', {
        detail: `No signed checksum for ${assets.appImage.name}`,
      })
    }

    const target = await this.resolveInstallTarget()
    const tempPath = join(dirname(target.path), `.syncra-update-${randomUUID()}.tmp`)

    try {
      await this.downloadVerifiedAppImage(assets.appImage, expectedDigest, tempPath)
      await chmod(tempPath, (target.mode | 0o100) & 0o777)
      await rename(tempPath, target.path)
    } catch (error) {
      await rm(tempPath, { force: true }).catch(() => undefined)
      if (error instanceof AppError) throw error
      throw new AppError('update_install_failed', { detail: errorMessage(error) })
    }
  }

  private resolveReleaseAssets(info: UpdateInfo): {
    appImage: UpdateAsset
    checksums: UpdateAsset
    signature: UpdateAsset
  } {
    const archToken = this.arch === 'arm64' ? 'arm64' : this.arch === 'x64' ? 'x86_64' : this.arch
    const appImage = info.assets.find((asset) => asset.name.endsWith(`-${archToken}.AppImage`))
    const checksums = info.assets.find((asset) => asset.name === UPDATE_CHECKSUMS_ASSET)
    const signature = info.assets.find((asset) => asset.name === UPDATE_CHECKSUMS_SIGNATURE_ASSET)

    if (!appImage || !checksums || !signature) {
      throw new AppError('update_asset_missing', {
        detail: 'The release does not contain an AppImage, SHA256SUMS, and a Sigstore bundle',
      })
    }
    for (const asset of [appImage, checksums, signature]) {
      if (!this.isAllowedAssetUrl(asset.url)) {
        throw new AppError('update_asset_missing', {
          detail: `Unexpected release asset URL for ${asset.name}`,
        })
      }
    }

    return { appImage, checksums, signature }
  }

  private isAllowedAssetUrl(value: string): boolean {
    try {
      const url = new URL(value)
      return (
        url.protocol === 'https:' &&
        url.hostname === 'github.com' &&
        url.pathname.startsWith(
          `/${UPDATE_REPOSITORY_OWNER}/${UPDATE_REPOSITORY_NAME}/releases/download/`,
        )
      )
    } catch {
      return false
    }
  }

  private async fetchText(url: string, label: string, timeoutMs: number): Promise<string> {
    let response: Response
    try {
      response = await this.fetchImpl(url, {
        headers: {
          Accept: 'application/octet-stream',
          'User-Agent': `Syncra/${this.currentVersion}`,
        },
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      throw new AppError('update_download_failed', {
        detail: `${label}: ${errorMessage(error) ?? 'request failed'}`,
      })
    }
    if (!response.ok) {
      throw new AppError('update_download_failed', {
        detail: `${label}: GitHub responded with status ${response.status}`,
      })
    }
    try {
      return await response.text()
    } catch (error) {
      throw new AppError('update_download_failed', {
        detail: `${label}: ${errorMessage(error) ?? 'response could not be read'}`,
      })
    }
  }

  private async resolveInstallTarget(): Promise<{ path: string; mode: number }> {
    const configured = this.appImagePath
    if (!configured) throw new AppError('update_unsupported')

    try {
      const path = await realpath(configured)
      const target = await stat(path)
      if (!target.isFile()) throw new Error('The AppImage path is not a regular file')
      await access(dirname(path), fsConstants.W_OK)
      return { path, mode: target.mode & 0o777 }
    } catch (error) {
      throw new AppError('update_install_failed', { detail: errorMessage(error) })
    }
  }

  private async downloadVerifiedAppImage(
    asset: UpdateAsset,
    expectedDigest: string,
    targetPath: string,
  ): Promise<void> {
    let response: Response
    try {
      response = await this.fetchImpl(asset.url, {
        headers: {
          Accept: 'application/octet-stream',
          'User-Agent': `Syncra/${this.currentVersion}`,
        },
        signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
      })
    } catch (error) {
      throw new AppError('update_download_failed', {
        detail: errorMessage(error) ?? 'request failed',
      })
    }
    if (!response.ok || !response.body) {
      throw new AppError('update_download_failed', {
        detail: `GitHub responded with status ${response.status}`,
      })
    }

    const hash = createHash('sha256')
    let handle: FileHandle | null = null
    const reader = response.body.getReader()

    try {
      try {
        handle = await open(targetPath, 'wx', 0o600)
      } catch (error) {
        throw new AppError('update_install_failed', { detail: errorMessage(error) })
      }

      for (;;) {
        let chunk: Awaited<ReturnType<typeof reader.read>>
        try {
          chunk = await reader.read()
        } catch (error) {
          throw new AppError('update_download_failed', { detail: errorMessage(error) })
        }
        if (chunk.done) break
        if (!chunk.value || chunk.value.byteLength === 0) continue

        hash.update(chunk.value)
        try {
          await handle.write(chunk.value)
        } catch (error) {
          throw new AppError('update_install_failed', { detail: errorMessage(error) })
        }
      }
    } finally {
      try {
        reader.releaseLock()
      } catch {
        // The stream may already be closed or errored.
      }
      await handle?.close().catch(() => undefined)
    }

    if (hash.digest('hex') !== expectedDigest) {
      throw new AppError('update_checksum_mismatch')
    }
  }
}
