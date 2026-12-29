#!/usr/bin/env node
/**
 * Captures clean product screenshots for the README and the landing page.
 *
 * The script runs the built app against throwaway profiles, seeds demo
 * history/schedules/presets, and writes images to docs/screenshots and
 * site/public/screenshots. All demo paths live under the OS temp directory and
 * are removed when the run finishes, so no personal data ends up in an image.
 *
 * Usage: npm run build && npm run capture:screenshots
 */
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const work = mkdtempSync(join(tmpdir(), 'syncra-shots-'))
const docsDir = join(root, 'docs/screenshots')
const siteDir = join(root, 'site/public/screenshots')
let demoLive = join(tmpdir(), 'syncra-demo')
let ownsDemoDir = false
try {
  mkdirSync(demoLive)
  ownsDemoDir = true
} catch {
  demoLive = join(work, 'live')
}
const demoSource = '/home/demo/Projects/'
const demoBackup = 'nas.local:/volume1/Projects'
const keepTemp = process.env.SYNCRA_KEEP_SCREENSHOT_TEMP === '1'

mkdirSync(docsDir, { recursive: true })
mkdirSync(siteDir, { recursive: true })

const baseOptions = {
  mode: 'copy',
  conflict: 'overwrite',
  checksum: false,
  verifyAfter: true,
  dryRun: false,
  followSymlinks: false,
  compress: false,
  bandwidthLimitKbps: null,
  excludePatterns: [],
  sshCommand: null,
}

function options(overrides = {}) {
  return { ...baseOptions, ...overrides }
}

function request(source, destination, overrides = {}) {
  return { source, destination, options: options(overrides) }
}

function seedProfile(profileDir, settings, data) {
  const userData = join(profileDir, 'Syncra')
  mkdirSync(userData, { recursive: true })
  writeFileSync(
    join(userData, 'settings.json'),
    JSON.stringify(
      {
        language: 'en',
        theme: 'light',
        closeBehavior: 'background',
        notifications: true,
        backgroundNotified: true,
        ...settings,
      },
      null,
      2,
    ),
  )
  writeFileSync(join(userData, 'history.json'), JSON.stringify(data.history ?? [], null, 2))
  writeFileSync(join(userData, 'presets.json'), JSON.stringify(data.presets ?? [], null, 2))
  writeFileSync(join(userData, 'schedules.json'), JSON.stringify(data.schedules ?? [], null, 2))
}

function historyEntry(id, start, overrides) {
  return {
    id,
    label: null,
    source: '/home/demo/Documents/',
    destination: '/mnt/backup/documents',
    mode: 'copy',
    status: 'completed',
    filesTransferred: 120,
    bytesTransferred: 1024 * 1024 * 10,
    durationMs: 8000,
    startedAt: start,
    finishedAt: start + 8000,
    scheduled: false,
    dryRun: false,
    errorCode: null,
    errorDetail: null,
    ...overrides,
  }
}

function seededData() {
  const now = Date.now()
  const hour = 60 * 60 * 1000
  const day = 24 * hour

  const history = [
    historyEntry('h-01', now - 2 * hour, {
      label: 'Design archive',
      source: '/home/demo/Projects/design/',
      destination: '/mnt/backup/design',
      filesTransferred: 1284,
      bytesTransferred: 4_831_838_208,
      durationMs: 192_000,
      finishedAt: now - 2 * hour + 192_000,
      scheduled: true,
    }),
    historyEntry('h-02', now - 9 * hour, {
      label: 'Weekly photos',
      source: '/home/demo/Pictures/',
      destination: demoBackup,
      mode: 'mirror',
      filesTransferred: 342,
      bytesTransferred: 14_710_620_160,
      durationMs: 786_000,
      finishedAt: now - 9 * hour + 786_000,
      scheduled: true,
    }),
    historyEntry('h-03', now - day, {
      source: '/home/demo/Documents/',
      destination: '/mnt/backup/documents',
      filesTransferred: 120,
      bytesTransferred: 1_073_741_824,
      durationMs: 41_000,
      finishedAt: now - day + 41_000,
    }),
    historyEntry('h-04', now - day - 5 * hour, {
      label: 'Media library',
      source: '/home/demo/Media/',
      destination: '/mnt/backup/media',
      mode: 'move',
      filesTransferred: 0,
      bytesTransferred: 0,
      durationMs: 600,
      finishedAt: now - day - 5 * hour + 600,
      status: 'canceled',
    }),
    historyEntry('h-05', now - 2 * day, {
      label: 'Nightly documents',
      source: '/home/demo/Documents/',
      destination: 'nas.local:/volume1/Documents',
      status: 'failed',
      filesTransferred: 37,
      bytesTransferred: 25_690_112,
      durationMs: 3200,
      finishedAt: now - 2 * day + 3200,
      scheduled: true,
      errorCode: 'rsync_exit',
      errorDetail: 'rsync: connection unexpectedly closed',
    }),
    historyEntry('h-06', now - 3 * day, {
      source: '/home/demo/Projects/',
      destination: '/mnt/backup/Projects',
      mode: 'mirror',
      filesTransferred: 8061,
      bytesTransferred: 3_865_470_566,
      durationMs: 252_000,
      finishedAt: now - 3 * day + 252_000,
    }),
    historyEntry('h-07', now - 4 * day, {
      label: 'Code and notes',
      source: '/home/demo/Notes/',
      destination: '/mnt/backup/notes',
      dryRun: true,
      filesTransferred: 0,
      bytesTransferred: 0,
      durationMs: 900,
      finishedAt: now - 4 * day + 900,
    }),
  ]

  const presets = [
    {
      id: 'p-01',
      name: 'Weekly photos',
      request: request('/home/demo/Pictures/', demoBackup, { mode: 'mirror', verifyAfter: true }),
      createdAt: now - 12 * day,
      updatedAt: now - 22 * hour,
    },
    {
      id: 'p-02',
      name: 'Documents to backup',
      request: request('/home/demo/Documents/', '/mnt/backup/documents', {
        excludePatterns: ['.cache', '*.tmp'],
      }),
      createdAt: now - 30 * day,
      updatedAt: now - 3 * day,
    },
    {
      id: 'p-03',
      name: 'Design project sync',
      request: request('/home/demo/Projects/design/', '/mnt/backup/design', {
        conflict: 'update',
        checksum: true,
        verifyAfter: true,
      }),
      createdAt: now - 8 * day,
      updatedAt: now - 8 * day,
    },
  ]

  const schedules = [
    {
      id: 's-01',
      label: 'Nightly documents',
      cron: '0 2 * * *',
      enabled: true,
      request: request('/home/demo/Documents/', 'nas.local:/volume1/Documents'),
      createdAt: now - 40 * day,
    },
    {
      id: 's-02',
      label: 'Weekly photos',
      cron: '0 3 * * 0',
      enabled: true,
      request: request('/home/demo/Pictures/', demoBackup, { mode: 'mirror' }),
      createdAt: now - 25 * day,
    },
    {
      id: 's-03',
      label: 'Project archive',
      cron: '0 4 1 * *',
      enabled: false,
      request: request('/home/demo/Projects/', '/mnt/backup/projects', {
        mode: 'move',
        conflict: 'rename',
      }),
      createdAt: now - 11 * day,
    },
  ]

  return { history, presets, schedules }
}

async function launch(profileDir) {
  const app = await electron.launch({
    args: [
      '.',
      '--no-sandbox',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--disable-background-timer-throttling',
    ],
    env: {
      ...process.env,
      XDG_CONFIG_HOME: profileDir,
      XDG_CACHE_HOME: join(work, 'cache'),
      LANG: 'en_US.UTF-8',
    },
  })
  const page = await app.firstWindow()
  await page.waitForSelector('h1', { timeout: 30_000 })
  await app.evaluate(({ BrowserWindow }) => {
    const window = BrowserWindow.getAllWindows()[0]
    if (!window) return
    window.show()
    window.focus()
  })
  await page.evaluate(() => document.fonts.ready)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(400)
  return { app, page }
}

async function capture(page, name) {
  const target = join(docsDir, `${name}.png`)
  await page.screenshot({ path: target, animations: 'disabled', caret: 'hide' })
  copyFileSync(target, join(siteDir, `${name}.png`))
  console.log(`captured ${name}.png`)
}

async function blur(page) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const main = document.querySelector('main')
    main?.parentElement?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
  })
  await page.waitForTimeout(150)
}

async function waitForStart(page) {
  await page.waitForFunction(
    () => {
      const button = [...document.querySelectorAll('button')].find(
        (element) => element.textContent?.trim() === 'Start transfer',
      )
      return button instanceof HTMLButtonElement && !button.disabled
    },
    undefined,
    { timeout: 20_000 },
  )
}

function nav(page, name) {
  return page.getByRole('navigation').getByRole('button', { name })
}

async function fillPaths(page, source, destination) {
  await page.getByPlaceholder('/home/user/Documents or user@host:/srv/data').fill(source)
  await page.getByPlaceholder('/mnt/backup or user@host:/srv/backup').fill(destination)
}

async function captureSeededScreens() {
  const profile = join(work, 'profile-ui')
  seedProfile(profile, { theme: 'light', uiMode: 'advanced' }, seededData())
  const { app, page } = await launch(profile)

  try {
    await fillPaths(page, demoSource, demoBackup)
    await page.getByRole('switch', { name: 'Verify after transfer' }).click()
    await blur(page)
    await capture(page, 'transfer-light')

    await page.getByRole('button', { name: 'Arabic', exact: true }).click()
    await page.waitForFunction(() => document.documentElement.lang === 'ar')
    await page.waitForTimeout(400)
    await blur(page)
    await capture(page, 'transfer-ar')

    await page.getByRole('button', { name: 'English', exact: true }).click()
    await page.waitForFunction(() => document.documentElement.lang === 'en')

    await nav(page, 'History').click()
    await page.waitForSelector('table tbody tr')
    await blur(page)
    await capture(page, 'history')

    await nav(page, 'Schedules').click()
    await page.waitForSelector('text=Nightly documents')
    await blur(page)
    await capture(page, 'schedules')

    await nav(page, 'Presets').click()
    await page.waitForSelector('text=Documents to backup')
    await blur(page)
    await capture(page, 'presets')

    await nav(page, 'Settings').click()
    await page.waitForSelector('text=Transfer engine')
    await blur(page)
    await capture(page, 'settings')

    await page.getByRole('button', { name: 'Dark', exact: true }).click()
    await page.waitForFunction(() => document.documentElement.classList.contains('dark'))
    await nav(page, 'New transfer').click()
    await page.waitForSelector('h1')
    await fillPaths(page, demoSource, demoBackup)
    await blur(page)
    await capture(page, 'transfer-dark')
  } finally {
    await app.close()
  }
}

async function captureActivity() {
  const profile = join(work, 'profile-live')
  seedProfile(profile, { theme: 'light', uiMode: 'advanced' }, {})
  const designSource = join(demoLive, 'Design')
  const designDest = join(demoLive, 'Design-backup')
  const moviesSource = join(demoLive, 'Movies')
  const moviesDest = join(demoLive, 'Movies-backup')

  for (const directory of [designSource, designDest, moviesSource, moviesDest]) {
    mkdirSync(directory, { recursive: true })
  }
  writeFileSync(join(designSource, 'brand-guide.pdf'), Buffer.alloc(512 * 1024, 3))
  writeFileSync(join(designSource, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>\n')
  writeFileSync(join(designSource, 'palette.json'), '{\n  "primary": "#4f46e5"\n}\n')
  writeFileSync(join(moviesSource, 'vacation.bin'), Buffer.alloc(64 * 1024 * 1024, 9))

  const { app, page } = await launch(profile)
  try {
    await fillPaths(page, `${designSource}/`, designDest)
    await waitForStart(page)
    await page.getByRole('button', { name: 'Start transfer' }).click()
    await page.waitForSelector('text=Finished this session', { timeout: 30_000 })

    await nav(page, 'New transfer').click()
    await fillPaths(page, `${moviesSource}/`, moviesDest)
    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByLabel('Bandwidth limit').fill('2048')
    await waitForStart(page)
    await page.getByRole('button', { name: 'Start transfer' }).click()
    await page.waitForSelector('text=In progress', { timeout: 15_000 })
    await page.waitForTimeout(4500)
    await blur(page)
    await capture(page, 'activity')

    await page.getByRole('button', { name: 'Cancel' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel transfer' }).click()
    await page.waitForSelector('text=Canceled', { timeout: 15_000 })
  } finally {
    await app.close()
  }
}

async function main() {
  await captureSeededScreens()
  await captureActivity()
  console.log(`Screenshots written to ${docsDir} and ${siteDir}`)
}

try {
  await main()
} finally {
  if (keepTemp) {
    console.log(`Kept temporary profile and demo files in ${work}`)
  } else {
    if (ownsDemoDir) rmSync(demoLive, { recursive: true, force: true })
    rmSync(work, { recursive: true, force: true })
  }
}
