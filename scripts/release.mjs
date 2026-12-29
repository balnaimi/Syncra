#!/usr/bin/env node
/**
 * Prepares a release: bumps the version in the app and site manifests, moves
 * the Unreleased changelog entries into a dated section, commits, and tags.
 *
 * Usage: npm run release -- <patch|minor|major|x.y.z> [--dry-run] [--push]
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import semver from 'semver'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flags = new Set(args.filter((arg) => arg.startsWith('--')))
const target = args.find((arg) => !arg.startsWith('--'))
const allowedFlags = new Set(['--dry-run', '--push'])

for (const flag of flags) {
  if (!allowedFlags.has(flag)) {
    console.error(`Unknown option: ${flag}`)
    process.exit(1)
  }
}

if (!target) {
  console.error('Usage: npm run release -- <patch|minor|major|x.y.z> [--dry-run] [--push]')
  process.exit(1)
}

const dryRun = flags.has('--dry-run')
const push = flags.has('--push')

function fail(message) {
  console.error(message)
  process.exit(1)
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
}

function git(...gitArgs) {
  return execFileSync('git', gitArgs, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
}

const branch = git('rev-parse', '--abbrev-ref', 'HEAD').trim()
if (branch !== 'main') fail(`Releases must be prepared on main (current branch: ${branch}).`)
if (git('status', '--porcelain').trim() !== '') fail('The working tree is not clean.')

const appPath = join(root, 'package.json')
const app = readJson(appPath)
const currentVersion = app.version
const repositoryUrl = app.repository?.url?.replace(/\.git$/, '')
if (!repositoryUrl) fail('package.json is missing repository.url.')

let nextVersion
if (['patch', 'minor', 'major'].includes(target)) {
  nextVersion = semver.inc(currentVersion, target)
} else {
  nextVersion = semver.valid(target)
}

if (!nextVersion) fail(`Invalid release target: ${target}`)
if (!semver.gt(nextVersion, currentVersion)) {
  fail(
    `The new version (${nextVersion}) must be greater than the current version (${currentVersion}).`,
  )
}

const sitePath = join(root, 'site/package.json')
const site = readJson(sitePath)
if (site.version !== currentVersion) {
  fail(`site/package.json (${site.version}) does not match the app version (${currentVersion}).`)
}

const changelogPath = join(root, 'CHANGELOG.md')
const changelog = readFileSync(changelogPath, 'utf8')
const unreleased = /(^## \[Unreleased\]\s*\n)([\s\S]*?)(?=^## \[|^\[[^\]]+\]:\s+\S)/m
const match = changelog.match(unreleased)
if (!match) fail('CHANGELOG.md is missing an Unreleased section.')

const unreleasedBody = (match[2] ?? '').trim()
const hasEntries = unreleasedBody
  .split(/\r?\n/)
  .some((line) => line.trim().length > 0 && !line.trim().startsWith('###'))
if (!hasEntries) {
  fail('CHANGELOG.md has no Unreleased entries. Add them before cutting a release.')
}

const date = new Date().toISOString().slice(0, 10)
const replacement = `## [Unreleased]\n\n## [${nextVersion}] - ${date}\n\n${unreleasedBody}\n\n`
let nextChangelog = changelog.replace(unreleased, replacement)

if (!/^\[Unreleased\]:/m.test(nextChangelog)) {
  fail('CHANGELOG.md is missing an [Unreleased] link reference.')
}
nextChangelog = nextChangelog.replace(
  /^\[Unreleased\]:.*$/m,
  `[Unreleased]: ${repositoryUrl}/compare/v${nextVersion}...HEAD`,
)
if (!new RegExp(`^\\[${nextVersion.replace(/\./g, '\\.')}\\]:`, 'm').test(nextChangelog)) {
  nextChangelog = nextChangelog.replace(
    /^(\[Unreleased\]:.*)$/m,
    `$1\n[${nextVersion}]: ${repositoryUrl}/releases/tag/v${nextVersion}`,
  )
}
if (!nextChangelog.endsWith('\n')) nextChangelog += '\n'

console.log(`Syncra ${currentVersion} -> ${nextVersion}${dryRun ? ' (dry run)' : ''}`)

if (dryRun) {
  console.log('Changelog section that would be created:')
  console.log(unreleasedBody)
  console.log(
    `Files that would change: package.json, package-lock.json, site/package.json, site/package-lock.json, CHANGELOG.md`,
  )
  process.exit(0)
}

app.version = nextVersion
writeJson(appPath, app)
const appLockPath = join(root, 'package-lock.json')
const appLock = readJson(appLockPath)
appLock.version = nextVersion
if (appLock.packages?.['']) appLock.packages[''].version = nextVersion
writeJson(appLockPath, appLock)

site.version = nextVersion
writeJson(sitePath, site)
const siteLockPath = join(root, 'site/package-lock.json')
const siteLock = readJson(siteLockPath)
siteLock.version = nextVersion
if (siteLock.packages?.['']) siteLock.packages[''].version = nextVersion
writeJson(siteLockPath, siteLock)

writeFileSync(changelogPath, nextChangelog)

git(
  'add',
  'package.json',
  'package-lock.json',
  'site/package.json',
  'site/package-lock.json',
  'CHANGELOG.md',
)
git('commit', '-m', `chore(release): v${nextVersion}`)
git('tag', '-a', `v${nextVersion}`, '-m', `Syncra v${nextVersion}`)

console.log(`Created commit and tag v${nextVersion}.`)

if (push) {
  git('push', 'origin', 'main')
  git('push', 'origin', `v${nextVersion}`)
  console.log(`Pushed main and v${nextVersion}. The release workflow will publish the release.`)
} else {
  console.log('Next steps: git push origin main --follow-tags')
}
