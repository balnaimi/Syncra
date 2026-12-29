#!/usr/bin/env node
/**
 * Prints the changelog section for a version, for use as GitHub Release notes.
 *
 * Usage: node scripts/extract-changelog.mjs [version]
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const version = process.argv[2] ?? manifest.version

if (!version || typeof version !== 'string') {
  console.error('No version was provided.')
  process.exit(1)
}

const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const headingPattern = new RegExp(`^## \\[${escaped}\\]`)
const lines = readFileSync(join(root, 'CHANGELOG.md'), 'utf8').split(/\r?\n/)
const start = lines.findIndex((line) => headingPattern.test(line))

if (start === -1) {
  console.error(`No changelog section found for version ${version}.`)
  process.exit(1)
}

const end = lines.findIndex(
  (line, index) => index > start && (/^## \[/.test(line) || /^\[[^\]]+\]:\s+\S/.test(line)),
)
const section = lines
  .slice(start + 1, end === -1 ? undefined : end)
  .join('\n')
  .trim()

if (!section) {
  console.error(`The changelog section for version ${version} is empty.`)
  process.exit(1)
}

process.stdout.write(`${section}\n`)
