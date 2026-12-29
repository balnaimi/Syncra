import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppError, isAppError } from '../../src/main/errors'
import { nullLogger } from '../../src/main/services/logger'
import type { SignedChecksumsInput } from '../../src/main/services/update-verifier'
import { UpdatesService } from '../../src/main/services/updates'
import { makeTempDir, removeTempDir } from '../helpers/temp'

const apiUrl = 'https://api.github.com/repos/balnaimi/Syncra/releases/latest'
const tag = 'v2.1.0'
const assetBase = `https://github.com/balnaimi/Syncra/releases/download/${tag}`
const appImageName = 'syncra-2.1.0-x86_64.AppImage'
const appImageBytes = Buffer.from('#!/bin/sh\necho syncra update test\n')
const signedDigest = createHash('sha256').update(appImageBytes).digest('hex')
const signatureJson = '{"mediaType":"application/vnd.dev.sigstore.bundle+json;version=0.3"}'
const checksums = `${signedDigest}  ${appImageName}\n${'0'.repeat(64)}  syncra_2.1.0_amd64.deb\n`

const releasePayload = {
  tag_name: tag,
  name: 'Syncra 2.1.0',
  html_url: 'https://github.com/balnaimi/Syncra/releases/tag/v2.1.0',
  published_at: '2026-12-29T00:00:00Z',
  body: '## Added\n- Something new',
  assets: [
    {
      name: appImageName,
      browser_download_url: `${assetBase}/${appImageName}`,
      size: appImageBytes.byteLength,
    },
    {
      name: 'syncra-2.1.0-arm64.AppImage',
      browser_download_url: `${assetBase}/syncra-2.1.0-arm64.AppImage`,
      size: 1,
    },
    {
      name: 'SHA256SUMS',
      browser_download_url: `${assetBase}/SHA256SUMS`,
      size: checksums.length,
    },
    {
      name: 'SHA256SUMS.sigstore.json',
      browser_download_url: `${assetBase}/SHA256SUMS.sigstore.json`,
      size: signatureJson.length,
    },
  ],
}

const directories: string[] = []

afterEach(() => {
  for (const directory of directories.splice(0)) removeTempDir(directory)
})

function makeAppImage(): { directory: string; path: string } {
  const directory = makeTempDir('syncra-update-')
  directories.push(directory)
  const path = join(directory, appImageName)
  writeFileSync(path, 'old appimage\n', { mode: 0o750 })
  return { directory, path }
}

function urlOf(input: unknown): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return (input as Request).url
}

function makeFetch(payload: unknown = releasePayload, status = 200): typeof fetch {
  return vi.fn(async (input: unknown, init?: RequestInit) => {
    if (init?.signal?.aborted) throw new Error('aborted')
    const url = urlOf(input)
    if (url === apiUrl) {
      return new Response(JSON.stringify(payload), {
        status,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    if (url === `${assetBase}/SHA256SUMS`) return new Response(checksums)
    if (url === `${assetBase}/SHA256SUMS.sigstore.json`) return new Response(signatureJson)
    if (url === `${assetBase}/${appImageName}`) return new Response(appImageBytes)
    throw new Error(`Unexpected request: ${url}`)
  }) as unknown as typeof fetch
}

function makeVerifier(digests: Record<string, string> = { [appImageName]: signedDigest }) {
  return vi.fn(async (_input: SignedChecksumsInput) => new Map(Object.entries(digests)))
}

function makeService(
  fetchImpl: typeof fetch,
  overrides: {
    appImagePath?: string | null
    platform?: NodeJS.Platform
    isPackaged?: boolean
    currentVersion?: string
    arch?: string
    verifySignedChecksums?: ReturnType<typeof makeVerifier>
  } = {},
): UpdatesService {
  return new UpdatesService({
    currentVersion: overrides.currentVersion ?? '2.0.0',
    logger: nullLogger,
    fetchImpl,
    platform: overrides.platform ?? 'linux',
    isPackaged: overrides.isPackaged ?? true,
    appImagePath: overrides.appImagePath ?? null,
    arch: overrides.arch ?? 'x64',
    verifySignedChecksums: overrides.verifySignedChecksums,
  })
}

function expectAppError(error: unknown, code: string): void {
  expect(isAppError(error)).toBe(true)
  if (isAppError(error)) expect(error.code).toBe(code)
}

async function expectAppErrorFrom(promise: Promise<unknown>, code: string): Promise<void> {
  try {
    await promise
  } catch (error) {
    expectAppError(error, code)
    return
  }
  throw new Error(`Expected the operation to fail with ${code}`)
}

function expectOnlyAppImage(directory: string): void {
  expect(readdirSync(directory)).toEqual([appImageName])
}

describe('UpdatesService', () => {
  it('finds a newer release and maps assets and the release tag', async () => {
    const service = makeService(makeFetch(), { appImagePath: '/tmp/syncra.AppImage' })
    const result = await service.check()
    expect(result.status).toBe('available')
    expect(result.info?.latestVersion).toBe('2.1.0')
    expect(result.info?.tagName).toBe('v2.1.0')
    expect(result.info?.assets[0]?.name).toBe(appImageName)
    expect(result.info?.notes).toContain('Something new')
  })

  it('reports an up-to-date release', async () => {
    const service = makeService(makeFetch(), { currentVersion: '2.1.0' })
    const result = await service.check()
    expect(result.status).toBe('up-to-date')
    expect(result.info?.available).toBe(false)
  })

  it('treats HTTP failures, invalid tags, and network errors as errors', async () => {
    const serverError = makeService(makeFetch({}, 500))
    expect((await serverError.check()).status).toBe('error')

    const invalidTag = makeService(makeFetch({ ...releasePayload, tag_name: 'nightly' }))
    expect((await invalidTag.check()).status).toBe('error')

    const offline = makeService(
      vi.fn(async () => {
        throw new Error('offline')
      }) as unknown as typeof fetch,
    )
    expect((await offline.check()).status).toBe('error')
  })

  it('installs a verified AppImage atomically and preserves its permissions', async () => {
    const { directory, path } = makeAppImage()
    const verifier = makeVerifier()
    const fetchImpl = makeFetch()
    const service = makeService(fetchImpl, {
      appImagePath: path,
      verifySignedChecksums: verifier,
    })

    expect(service.isInstallSupported()).toBe(true)
    const result = await service.installUpdate()

    expect(result).toEqual({ status: 'installed', version: '2.1.0' })
    expect(readFileSync(path)).toEqual(appImageBytes)
    expect(statSync(path).mode & 0o777).toBe(0o750)
    expectOnlyAppImage(directory)
    expect(verifier).toHaveBeenCalledWith({
      checksums,
      signatureBundle: signatureJson,
      tagName: tag,
    })

    const callsBeforeSecondInstall = (fetchImpl as unknown as { mock: { calls: unknown[] } }).mock
      .calls.length
    const second = await service.installUpdate()
    expect(second).toEqual({ status: 'installed', version: '2.1.0' })
    const callsAfterSecondInstall = (fetchImpl as unknown as { mock: { calls: unknown[] } }).mock
      .calls.length
    expect(callsAfterSecondInstall).toBe(callsBeforeSecondInstall + 1)
  })

  it('rejects a download that does not match the signed checksum', async () => {
    const { directory, path } = makeAppImage()
    const service = makeService(makeFetch(), {
      appImagePath: path,
      verifySignedChecksums: makeVerifier({ [appImageName]: 'f'.repeat(64) }),
    })

    await expectAppErrorFrom(service.installUpdate(), 'update_checksum_mismatch')
    expect(readFileSync(path, 'utf8')).toBe('old appimage\n')
    expectOnlyAppImage(directory)
  })

  it('does not download the AppImage when signature verification fails', async () => {
    const { directory, path } = makeAppImage()
    const verifier = vi.fn(async () => {
      throw new AppError('update_signature_invalid', { detail: 'untrusted signer' })
    })
    const fetchImpl = makeFetch()
    const service = makeService(fetchImpl, {
      appImagePath: path,
      verifySignedChecksums: verifier,
    })

    await expectAppErrorFrom(service.installUpdate(), 'update_signature_invalid')
    expect(readFileSync(path, 'utf8')).toBe('old appimage\n')
    expectOnlyAppImage(directory)
    const requested = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls.map(
      (call) => urlOf(call[0]),
    )
    expect(requested).toContain(`${assetBase}/SHA256SUMS.sigstore.json`)
    expect(requested).not.toContain(`${assetBase}/${appImageName}`)
  })

  it('requires a signed manifest, an architecture match, and trusted asset URLs', async () => {
    const { path } = makeAppImage()

    const withoutSignature = {
      ...releasePayload,
      assets: releasePayload.assets.filter((asset) => asset.name !== 'SHA256SUMS.sigstore.json'),
    }
    const missingSignature = makeService(makeFetch(withoutSignature), {
      appImagePath: path,
      verifySignedChecksums: makeVerifier(),
    })
    await expectAppErrorFrom(missingSignature.installUpdate(), 'update_asset_missing')

    const armOnly = {
      ...releasePayload,
      assets: releasePayload.assets.filter((asset) => asset.name !== appImageName),
    }
    const wrongArchitecture = makeService(makeFetch(armOnly), {
      appImagePath: path,
      verifySignedChecksums: makeVerifier(),
    })
    await expectAppErrorFrom(wrongArchitecture.installUpdate(), 'update_asset_missing')

    const untrusted = {
      ...releasePayload,
      assets: releasePayload.assets.map((asset) =>
        asset.name === appImageName
          ? { ...asset, browser_download_url: `https://example.com/${appImageName}` }
          : asset,
      ),
    }
    const untrustedAssets = makeService(makeFetch(untrusted), {
      appImagePath: path,
      verifySignedChecksums: makeVerifier(),
    })
    await expectAppErrorFrom(untrustedAssets.installUpdate(), 'update_asset_missing')
  })

  it('refuses automatic installation outside a packaged Linux AppImage', async () => {
    const { path } = makeAppImage()
    for (const overrides of [
      { platform: 'darwin' as const, isPackaged: true, appImagePath: path },
      { platform: 'linux' as const, isPackaged: false, appImagePath: path },
      { platform: 'linux' as const, isPackaged: true, appImagePath: null },
      { platform: 'linux' as const, isPackaged: true, appImagePath: 'relative.AppImage' },
    ]) {
      const fetchImpl = makeFetch()
      const service = makeService(fetchImpl, {
        ...overrides,
        verifySignedChecksums: makeVerifier(),
      })
      expect(service.isInstallSupported()).toBe(false)
      await expectAppErrorFrom(service.installUpdate(), 'update_unsupported')
      expect(fetchImpl).not.toHaveBeenCalled()
    }
  })

  it('returns up to date without downloading when there is no newer release', async () => {
    const { directory, path } = makeAppImage()
    const fetchImpl = makeFetch()
    const service = makeService(fetchImpl, {
      appImagePath: path,
      currentVersion: '2.1.0',
      verifySignedChecksums: makeVerifier(),
    })

    expect(await service.installUpdate()).toEqual({ status: 'up-to-date', version: '2.1.0' })
    expect(readFileSync(path, 'utf8')).toBe('old appimage\n')
    expectOnlyAppImage(directory)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('reports a release check failure during installation', async () => {
    const { path } = makeAppImage()
    const service = makeService(makeFetch({}, 500), {
      appImagePath: path,
      verifySignedChecksums: makeVerifier(),
    })
    await expectAppErrorFrom(service.installUpdate(), 'update_download_failed')
  })
})
