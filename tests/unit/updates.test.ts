import { describe, expect, it, vi } from 'vitest'
import { nullLogger } from '../../src/main/services/logger'
import { UpdatesService } from '../../src/main/services/updates'

const releasePayload = {
  tag_name: 'v2.1.0',
  name: 'Syncra 2.1.0',
  html_url: 'https://github.com/balnaimi/Syncra/releases/tag/v2.1.0',
  published_at: '2026-12-29T00:00:00Z',
  body: '## Added\n- Something new',
  assets: [
    {
      name: 'syncra-2.1.0-x64.AppImage',
      browser_download_url: 'https://example.com/syncra.AppImage',
      size: 1234,
    },
  ],
}

function mockFetch(payload: unknown, status = 200): typeof fetch {
  return vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  })) as unknown as typeof fetch
}

describe('UpdatesService', () => {
  it('finds a newer release and maps assets', async () => {
    const service = new UpdatesService({
      currentVersion: '2.0.0',
      logger: nullLogger,
      fetchImpl: mockFetch(releasePayload),
    })
    const result = await service.check()
    expect(result.status).toBe('available')
    expect(result.info?.latestVersion).toBe('2.1.0')
    expect(result.info?.assets[0]?.name).toBe('syncra-2.1.0-x64.AppImage')
    expect(result.info?.notes).toContain('Something new')
  })

  it('reports an up-to-date release', async () => {
    const service = new UpdatesService({
      currentVersion: '2.1.0',
      logger: nullLogger,
      fetchImpl: mockFetch(releasePayload),
    })
    const result = await service.check()
    expect(result.status).toBe('up-to-date')
    expect(result.info?.available).toBe(false)
  })

  it('treats HTTP failures, invalid tags, and network errors as errors', async () => {
    const serverError = new UpdatesService({
      currentVersion: '2.0.0',
      logger: nullLogger,
      fetchImpl: mockFetch({}, 500),
    })
    expect((await serverError.check()).status).toBe('error')

    const invalidTag = new UpdatesService({
      currentVersion: '2.0.0',
      logger: nullLogger,
      fetchImpl: mockFetch({ ...releasePayload, tag_name: 'nightly' }),
    })
    expect((await invalidTag.check()).status).toBe('error')

    const offline = new UpdatesService({
      currentVersion: '2.0.0',
      logger: nullLogger,
      fetchImpl: vi.fn(async () => {
        throw new Error('offline')
      }) as unknown as typeof fetch,
    })
    expect((await offline.check()).status).toBe('error')
  })
})
