import type { Bundle } from 'sigstore'
import {
  UPDATE_OIDC_ISSUER,
  UPDATE_RELEASE_WORKFLOW,
  UPDATE_REPOSITORY_NAME,
  UPDATE_REPOSITORY_OWNER,
} from '../../shared/constants'
import { AppError } from '../errors'

const VERIFY_TIMEOUT_MS = 30_000
export interface SignedChecksumsInput {
  checksums: string
  signatureBundle: string
  tagName: string
}

export interface VerifyBundleOptions {
  certificateIssuer: string
  certificateIdentityURI: string
  timeout: number
}

export type VerifyBundle = (
  bundle: Bundle,
  payload: Buffer,
  options: VerifyBundleOptions,
) => Promise<unknown>

export type VerifySignedChecksums = (input: SignedChecksumsInput) => Promise<Map<string, string>>

function errorMessage(error: unknown): string | null {
  if (error instanceof Error) return error.message.slice(0, 2000)
  return null
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * The Fulcio certificate issued to a GitHub Actions workflow encodes this
 * identity in its subjectAlternativeName extension.  Keeping it tied to the
 * tag means a signature for another release cannot be replayed for this one.
 */
export function releaseSignerIdentity(tagName: string): string {
  return `https://github.com/${UPDATE_REPOSITORY_OWNER}/${UPDATE_REPOSITORY_NAME}/${UPDATE_RELEASE_WORKFLOW}@refs/tags/${tagName}`
}

/**
 * Parses the output of `sha256sum`: "<64 hex digits><whitespace><filename>".
 * Only plain file names are accepted so a crafted manifest cannot make the
 * updater inspect or write outside the expected asset names.
 */
export function parseChecksumFile(content: string): Map<string, string> {
  const digestPattern = /^([a-fA-F0-9]{64})\s+\*?(.+)$/
  const result = new Map<string, string>()

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue

    const match = digestPattern.exec(trimmed)
    if (!match) throw new Error('Malformed SHA256SUMS entry')

    const digest = (match[1] ?? '').toLowerCase()
    const name = (match[2] ?? '').trim()
    if (
      !name ||
      name === '.' ||
      name === '..' ||
      name.includes('/') ||
      name.includes('\\') ||
      name.includes('\0') ||
      name !== name.split('/').pop()
    ) {
      throw new Error('Invalid file name in SHA256SUMS')
    }
    if (result.has(name)) throw new Error(`Duplicate SHA256SUMS entry: ${name}`)
    result.set(name, digest)
  }

  if (result.size === 0) throw new Error('SHA256SUMS is empty')
  return result
}

/**
 * Verifies the checksums file against the Sigstore signature bundle produced
 * by the release workflow, then returns the signed file digests.
 */
export async function verifySignedChecksums(
  input: SignedChecksumsInput,
  verifyBundle?: VerifyBundle,
): Promise<Map<string, string>> {
  const tagName = input.tagName.trim()
  if (!tagName || /[\r\n\0]/.test(tagName)) {
    throw new AppError('update_manifest_invalid', { detail: 'Invalid release tag' })
  }

  let bundle: Bundle
  try {
    bundle = JSON.parse(input.signatureBundle) as Bundle
  } catch (error) {
    throw new AppError('update_signature_invalid', { detail: errorMessage(error) })
  }

  const payload = Buffer.from(input.checksums, 'utf8')
  const options: VerifyBundleOptions = {
    certificateIssuer: UPDATE_OIDC_ISSUER,
    certificateIdentityURI: `^${escapeRegExp(releaseSignerIdentity(tagName))}$`,
    timeout: VERIFY_TIMEOUT_MS,
  }

  try {
    if (verifyBundle) {
      await verifyBundle(bundle, payload, options)
    } else {
      const { verify } = await import('sigstore')
      await verify(bundle, payload, options)
    }
  } catch (error) {
    // AppError is reserved for our own validation failures.  Anything thrown
    // by Sigstore means the cryptographic proof did not check out.
    throw new AppError('update_signature_invalid', { detail: errorMessage(error) })
  }

  try {
    return parseChecksumFile(input.checksums)
  } catch (error) {
    throw new AppError('update_manifest_invalid', { detail: errorMessage(error) })
  }
}
