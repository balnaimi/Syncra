#!/usr/bin/env node
/**
 * Signs a checksums file with Sigstore keyless signing (Fulcio + Rekor) using
 * the GitHub Actions OIDC identity, then verifies the resulting bundle against
 * the exact workflow identity that produced it.
 *
 * This only works inside GitHub Actions on a tag:
 *   GITHUB_ACTIONS=true
 *   id-token: write
 *
 * Usage: node scripts/sign-checksums.mjs release/SHA256SUMS
 */
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { sign, verify } from 'sigstore'

const ISSUER = 'https://token.actions.githubusercontent.com'
const REPOSITORY = 'balnaimi/Syncra'
const RELEASE_WORKFLOW = '.github/workflows/release.yml'

function fail(message) {
  console.error(message)
  process.exit(1)
}

if (process.env.GITHUB_ACTIONS !== 'true') {
  fail(
    'Refusing to sign outside GitHub Actions: no OIDC identity or transparency log is available.',
  )
}

const workflowRef = process.env.GITHUB_WORKFLOW_REF
const gitRef = process.env.GITHUB_REF
const serverUrl = process.env.GITHUB_SERVER_URL || 'https://github.com'

if (!workflowRef || !gitRef?.startsWith('refs/tags/')) {
  fail('Release checksums must be signed from a tag workflow (refs/tags/...).')
}
if (serverUrl !== 'https://github.com') {
  fail(`Unsupported GitHub server for Signing identity: ${serverUrl}`)
}
if (
  process.env.GITHUB_REPOSITORY !== REPOSITORY ||
  workflowRef !== `${REPOSITORY}/${RELEASE_WORKFLOW}@${gitRef}`
) {
  fail(
    `Release checksums must be signed by ${REPOSITORY}/${RELEASE_WORKFLOW} from this repository.`,
  )
}

const target = resolve(process.argv[2] ?? 'release/SHA256SUMS')
const payload = await readFile(target)
const expectedIdentity = `https://github.com/${workflowRef}`

const bundle = await sign(payload, { timeout: 30_000 })
const bundlePath = `${target}.sigstore.json`
await writeFile(bundlePath, `${JSON.stringify(bundle, null, 2)}\n`)

const signer = await verify(bundle, payload, { timeout: 30_000 })
const identity = {
  issuer: signer.identity?.extensions?.issuer ?? null,
  san: signer.identity?.subjectAlternativeName ?? null,
}

if (identity.issuer !== ISSUER || identity.san !== expectedIdentity) {
  fail(
    `Sigstore identity mismatch.\nExpected: ${ISSUER} ${expectedIdentity}\nActual:   ${identity.issuer} ${identity.san}`,
  )
}

console.log(`Signed ${target}`)
console.log(`Wrote ${bundlePath}`)
console.log(`Signer: ${identity.san}`)
console.log(`Issuer: ${identity.issuer}`)
