import { describe, expect, it } from 'vitest'
import { isAppError } from '../../src/main/errors'
import {
  parseChecksumFile,
  releaseSignerIdentity,
  type VerifyBundle,
  type VerifyBundleOptions,
  verifySignedChecksums,
} from '../../src/main/services/update-verifier'
import { UPDATE_OIDC_ISSUER } from '../../src/shared/constants'

const appImageName = 'syncra-2.1.0-x86_64.AppImage'
const digest = 'a'.repeat(64)
const checksums = `${digest}  ${appImageName}\n${'b'.repeat(64)}  syncra_2.1.0_amd64.deb\n`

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

describe('release signer identity', () => {
  it('binds the certificate identity to the release workflow and tag', () => {
    expect(releaseSignerIdentity('v2.1.0')).toBe(
      'https://github.com/balnaimi/Syncra/.github/workflows/release.yml@refs/tags/v2.1.0',
    )
  })
})

describe('parseChecksumFile', () => {
  it('parses sha256sum output with binary markers and CRLF line endings', () => {
    const parsed = parseChecksumFile(
      `${digest.toUpperCase()} *${appImageName}\r\n\r\n${'c'.repeat(64)}\tsyncra_2.1.0_amd64.deb\r\n`,
    )
    expect(parsed.get(appImageName)).toBe(digest)
    expect(parsed.get('syncra_2.1.0_amd64.deb')).toBe('c'.repeat(64))
    expect(parsed.size).toBe(2)
  })

  it('rejects malformed, duplicate, empty, and path-like entries', () => {
    expect(() => parseChecksumFile('')).toThrow()
    expect(() => parseChecksumFile('not a checksum')).toThrow()
    expect(() => parseChecksumFile(`${digest.slice(0, 63)}  ${appImageName}`)).toThrow()
    expect(() =>
      parseChecksumFile(`${digest}  ${appImageName}\n${digest}  ${appImageName}\n`),
    ).toThrow()
    expect(() => parseChecksumFile(`${digest}  ../${appImageName}`)).toThrow()
    expect(() => parseChecksumFile(`${digest}  nested/${appImageName}`)).toThrow()
    expect(() => parseChecksumFile(`${digest}  nested\\${appImageName}`)).toThrow()
    expect(() => parseChecksumFile(`${digest}  `)).toThrow()
  })
})

describe('verifySignedChecksums', () => {
  it('passes the exact workflow/tag policy and signed payload to Sigstore', async () => {
    const calls: {
      bundle: unknown
      payload: Buffer
      options: VerifyBundleOptions
    }[] = []
    const verifyBundle: VerifyBundle = async (bundle, payload, options) => {
      calls.push({ bundle, payload, options })
    }

    const result = await verifySignedChecksums(
      { checksums, signatureBundle: '{"mediaType":"test"}', tagName: 'v2.1.0' },
      verifyBundle,
    )

    expect(result.get(appImageName)).toBe(digest)
    expect(calls).toHaveLength(1)
    const call = calls[0]
    expect(call?.bundle).toEqual({ mediaType: 'test' })
    expect(call?.payload.equals(Buffer.from(checksums, 'utf8'))).toBe(true)
    expect(call?.options.certificateIssuer).toBe(UPDATE_OIDC_ISSUER)
    expect(call?.options.timeout).toBe(30_000)

    const identity = new RegExp(call?.options.certificateIdentityURI ?? '')
    expect(identity.test(releaseSignerIdentity('v2.1.0'))).toBe(true)
    expect(identity.test(releaseSignerIdentity('v2.1.1'))).toBe(false)
    expect(
      identity.test(
        'https://github.com/balnaimi/Syncra/.github/workflows/signing-smoke.yml@refs/tags/v2.1.0',
      ),
    ).toBe(false)
  })

  it('rejects malformed bundles and failed signature verification', async () => {
    await expectAppErrorFrom(
      verifySignedChecksums(
        { checksums, signatureBundle: '{not json', tagName: 'v2.1.0' },
        async () => undefined,
      ),
      'update_signature_invalid',
    )

    await expectAppErrorFrom(
      verifySignedChecksums({ checksums, signatureBundle: '{}', tagName: 'v2.1.0' }, async () => {
        throw new Error('certificate identity error')
      }),
      'update_signature_invalid',
    )
  })

  it('rejects a malformed tag or a manifest that is not a checksum file', async () => {
    await expectAppErrorFrom(
      verifySignedChecksums(
        { checksums, signatureBundle: '{}', tagName: 'v2.1.0\nignored' },
        async () => undefined,
      ),
      'update_manifest_invalid',
    )

    await expectAppErrorFrom(
      verifySignedChecksums(
        { checksums: 'garbage', signatureBundle: '{}', tagName: 'v2.1.0' },
        async () => undefined,
      ),
      'update_manifest_invalid',
    )
  })
})
