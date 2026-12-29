import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test as base } from '@playwright/test'
import { type ElectronApplication, _electron as electron, type Page } from 'playwright'

interface Fixtures {
  profileDir: string
  cacheDir: string
  workDir: string
  app: ElectronApplication
  page: Page
}

export const appEnv = (profileDir: string, cacheDir: string): Record<string, string> => ({
  ...process.env,
  XDG_CONFIG_HOME: profileDir,
  XDG_CACHE_HOME: cacheDir,
  LANG: 'ar_SA.UTF-8',
})

export const test = base.extend<Fixtures>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright requires an object destructuring pattern.
  profileDir: async ({}, use) => {
    const directory = mkdtempSync(join(tmpdir(), 'syncra-profile-'))
    await use(directory)
    rmSync(directory, { recursive: true, force: true })
  },
  // biome-ignore lint/correctness/noEmptyPattern: Playwright requires an object destructuring pattern.
  cacheDir: async ({}, use) => {
    const directory = mkdtempSync(join(tmpdir(), 'syncra-cache-'))
    await use(directory)
    rmSync(directory, { recursive: true, force: true })
  },
  // biome-ignore lint/correctness/noEmptyPattern: Playwright requires an object destructuring pattern.
  workDir: async ({}, use) => {
    const directory = mkdtempSync(join(tmpdir(), 'syncra-work-'))
    await use(directory)
    rmSync(directory, { recursive: true, force: true })
  },
  app: async ({ profileDir, cacheDir }, use) => {
    const app = await electron.launch({
      args: [
        '.',
        '--no-sandbox',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
        '--disable-background-timer-throttling',
      ],
      env: appEnv(profileDir, cacheDir),
    })
    await use(app)
    await app.close().catch(() => undefined)
  },
  page: async ({ app }, use) => {
    const page = await app.firstWindow()
    await page.waitForSelector('h1')
    await app.evaluate(({ BrowserWindow }) => {
      const window = BrowserWindow.getAllWindows()[0]
      window?.show()
      window?.focus()
    })
    await use(page)
  },
})

export { expect } from '@playwright/test'

export function nav(page: Page, name: string) {
  return page.getByRole('navigation').getByRole('button', { name })
}

export async function switchUiMode(page: Page, mode: 'Simple' | 'Advanced') {
  const group = page.getByRole('group', { name: 'Interface mode' })
  await group.getByRole('button', { name: mode, exact: true }).click()
  await group.locator('button[aria-pressed="true"]', { hasText: mode }).waitFor()
}

export function sourceInput(page: Page) {
  return page.getByPlaceholder('/home/user/Documents or user@host:/srv/data')
}

export function destinationInput(page: Page) {
  return page.getByPlaceholder('/mnt/backup or user@host:/srv/backup')
}

export function makePaths(workDir: string) {
  const source = join(workDir, 'source')
  const destination = join(workDir, 'destination')
  mkdirSync(source, { recursive: true })
  mkdirSync(destination, { recursive: true })
  return { source, destination }
}

export async function fillTransfer(page: Page, source: string, destination: string) {
  await sourceInput(page).fill(`${source}/`)
  await destinationInput(page).fill(destination)
}
