import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { _electron as electron } from 'playwright'
import {
  appEnv,
  destinationInput,
  expect,
  fillTransfer,
  makePaths,
  nav,
  sourceInput,
  switchUiMode,
  test,
} from './fixtures'

const en = JSON.parse(readFileSync(join(process.cwd(), 'locales', 'en.json'), 'utf8')) as {
  transfer: { title: string }
}
const ar = JSON.parse(readFileSync(join(process.cwd(), 'locales', 'ar.json'), 'utf8')) as {
  transfer: { title: string }
}

test('defaults to English even on an Arabic system locale and switches languages', async ({
  page,
}) => {
  expect(
    await page.evaluate(() => [document.documentElement.lang, document.documentElement.dir]),
  ).toEqual(['en', 'ltr'])
  await expect(page.locator('h1')).toHaveText(en.transfer.title)

  await page.getByRole('button', { name: 'Arabic', exact: true }).click()
  await page.waitForFunction(
    () => document.documentElement.lang === 'ar' && document.documentElement.dir === 'rtl',
  )
  await expect(page.locator('h1')).toHaveText(ar.transfer.title)

  await page.getByRole('button', { name: 'English', exact: true }).click()
  await page.waitForFunction(() => document.documentElement.lang === 'en')
  await expect(page.locator('h1')).toHaveText(en.transfer.title)
})

test('copies files with verification and records the result in history', async ({
  page,
  workDir,
}) => {
  await switchUiMode(page, 'Advanced')
  const { source, destination } = makePaths(workDir)
  writeFileSync(join(source, 'hello.txt'), 'hello from syncra\n')
  writeFileSync(join(source, 'data.bin'), Buffer.alloc(256 * 1024, 4))

  await fillTransfer(page, source, destination)
  await page.getByRole('switch', { name: 'Verify after transfer' }).click()
  await page.getByRole('button', { name: 'Start transfer' }).click()
  await page.waitForSelector('text=Finished this session', { timeout: 30_000 })

  expect(existsSync(join(destination, 'hello.txt'))).toBe(true)
  expect(existsSync(join(destination, 'data.bin'))).toBe(true)

  await nav(page, 'History').click()
  await page.waitForSelector('table')
  await expect(page.locator('table tbody tr')).toHaveCount(1)
  await expect(page.locator('table')).toContainText('Completed')
  await expect(page.locator('table')).toContainText(source)
})

test('asks before a mirror transfer and removes extra destination files', async ({
  page,
  workDir,
}) => {
  await switchUiMode(page, 'Advanced')
  const { source, destination } = makePaths(workDir)
  writeFileSync(join(source, 'keep.txt'), 'keep\n')
  writeFileSync(join(destination, 'extra.txt'), 'remove\n')

  await fillTransfer(page, source, destination)
  await page.getByRole('button', { name: /^Mirror/ }).click()
  await page.getByRole('button', { name: 'Start transfer' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('This transfer can delete files')
  await dialog.getByRole('button', { name: 'Start transfer' }).click()
  await page.waitForSelector('text=Finished this session', { timeout: 30_000 })

  expect(existsSync(join(destination, 'keep.txt'))).toBe(true)
  expect(existsSync(join(destination, 'extra.txt'))).toBe(false)
})

test('saves, loads, and runs a preset', async ({ page, workDir }) => {
  await switchUiMode(page, 'Advanced')
  const { source, destination } = makePaths(workDir)
  writeFileSync(join(source, 'preset.txt'), 'preset\n')

  await fillTransfer(page, source, destination)
  await page.getByRole('button', { name: 'Save preset' }).click()
  await page.getByRole('dialog').getByLabel('Preset name').fill('Weekly copy')
  await page.getByRole('dialog').getByRole('button', { name: 'Save preset' }).click()
  await page.waitForSelector('text=Preset saved', { timeout: 10_000 })

  await nav(page, 'Presets').click()
  await page.waitForSelector('text=Weekly copy')
  await page.getByRole('button', { name: 'Load' }).first().click()
  await expect(page.locator('h1')).toHaveText(en.transfer.title)
  await expect(sourceInput(page)).toHaveValue(`${source}/`)
  await expect(destinationInput(page)).toHaveValue(destination)

  await nav(page, 'Presets').click()
  await page.getByRole('button', { name: 'Run now' }).first().click()
  await page.waitForSelector('text=Finished this session', { timeout: 30_000 })
  await expect(page.locator('article')).toContainText('Weekly copy')
})

test('creates, runs, edits, and deletes a schedule', async ({ page, workDir }) => {
  await switchUiMode(page, 'Advanced')
  const { source, destination } = makePaths(workDir)
  writeFileSync(join(source, 'schedule.txt'), 'schedule\n')
  await fillTransfer(page, source, destination)

  await nav(page, 'Schedules').click()
  await page.getByRole('button', { name: 'New schedule' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('Nightly copy')
  await page.getByRole('dialog').getByRole('button', { name: 'Save schedule' }).click()
  await page.waitForSelector('text=Schedule created', { timeout: 10_000 })
  await expect(page.getByText('Nightly copy')).toBeVisible()

  await page.getByRole('button', { name: 'Run now' }).first().click()
  await page.waitForSelector('text=Finished this session', { timeout: 30_000 })
  await expect(page.locator('article')).toContainText('Nightly copy')

  await nav(page, 'Schedules').click()
  await page.getByRole('button', { name: 'Edit' }).first().click()
  await page.getByRole('dialog').getByLabel('Name').fill('Nightly copy 2')
  await page.getByRole('dialog').getByRole('button', { name: 'Save changes' }).click()
  await page.waitForSelector('text=Nightly copy 2', { timeout: 10_000 })

  await page.getByRole('button', { name: 'Delete' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await page.waitForSelector('text=Schedule deleted', { timeout: 10_000 })
  await expect(page.getByText('Nightly copy 2')).toHaveCount(0)
})

test('navigates with the command palette and changes theme', async ({ page }) => {
  await page.keyboard.press('Control+K')
  await page.getByPlaceholder('Search pages and actions…').fill('Settings')
  await page.keyboard.press('Enter')
  await expect(page.locator('h1')).toHaveText('Settings')

  await expect(page.getByText('Install updates automatically')).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Install updates automatically' })).toBeDisabled()
  await expect(
    page.getByText('Automatic updates are available in the packaged Linux AppImage.'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Dark', exact: true }).click()
  await page.waitForFunction(() => document.documentElement.classList.contains('dark'))
  await page.getByRole('button', { name: 'Light', exact: true }).click()
  await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
})

test('starts in simple mode, runs a copy, and opens the user guide', async ({ page, workDir }) => {
  const { source, destination } = makePaths(workDir)
  writeFileSync(join(source, 'simple.txt'), 'simple mode\n')

  const interfaceMode = page.getByRole('group', { name: 'Interface mode' })
  await expect(interfaceMode.getByRole('button', { name: 'Simple', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(nav(page, 'Schedules')).toHaveCount(0)
  await expect(page.getByText('If a file already exists')).toHaveCount(0)
  await expect(page.getByText('Sync', { exact: true })).toBeVisible()

  await fillTransfer(page, source, destination)
  await page.getByRole('button', { name: 'Start transfer' }).click()
  await page.waitForSelector('text=Finished this session', { timeout: 30_000 })
  expect(existsSync(join(destination, 'simple.txt'))).toBe(true)

  await switchUiMode(page, 'Advanced')
  await expect(nav(page, 'Schedules')).toBeVisible()
  await expect(nav(page, 'History')).toBeVisible()

  await nav(page, 'History').click()
  await expect(page.locator('h1')).toHaveText('History')
  await switchUiMode(page, 'Simple')
  await expect(page.locator('h1')).toHaveText(en.transfer.title)
  await expect(nav(page, 'History')).toHaveCount(0)

  await switchUiMode(page, 'Advanced')
  await nav(page, 'User guide').click()
  await expect(page.locator('h1')).toHaveText('User guide')
  await expect(page.getByText('Quick start')).toBeVisible()
  await expect(page.getByText('When files already exist')).toBeVisible()

  await page.getByRole('button', { name: 'Switch to Simple', exact: true }).click()
  await expect(interfaceMode.getByRole('button', { name: 'Simple', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(nav(page, 'Schedules')).toHaveCount(0)
})

test('simple sync asks before removing extra destination files', async ({ page, workDir }) => {
  const { source, destination } = makePaths(workDir)
  writeFileSync(join(source, 'keep.txt'), 'keep\n')
  writeFileSync(join(destination, 'extra.txt'), 'remove\n')

  await fillTransfer(page, source, destination)
  await page.getByRole('button', { name: /^Sync/ }).click()
  await expect(
    page.getByText('Sync can delete files that exist only at the destination.'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Start transfer' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('This transfer can delete files')
  await dialog.getByRole('button', { name: 'Start transfer' }).click()
  await page.waitForSelector('text=Finished this session', { timeout: 30_000 })

  expect(existsSync(join(destination, 'keep.txt'))).toBe(true)
  expect(existsSync(join(destination, 'extra.txt'))).toBe(false)
  expect(existsSync(join(source, 'keep.txt'))).toBe(true)
})

test('exports history as CSV', async ({ app, page, workDir }) => {
  await switchUiMode(page, 'Advanced')
  const { source, destination } = makePaths(workDir)
  writeFileSync(join(source, 'export.txt'), 'export\n')
  await fillTransfer(page, source, destination)
  await page.getByRole('button', { name: 'Start transfer' }).click()
  await page.waitForSelector('text=Finished this session', { timeout: 30_000 })

  const exportPath = join(workDir, 'history.csv')
  await app.evaluate(({ dialog }, filePath) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath })
  }, exportPath)

  await nav(page, 'History').click()
  await page.waitForSelector('table')
  await page.getByRole('button', { name: 'Export CSV' }).click()
  await page.waitForSelector('text=History exported', { timeout: 10_000 })

  const csv = readFileSync(exportPath, 'utf8')
  expect(csv).toContain('Started at')
  expect(csv).toContain('Completed')
  expect(csv).toContain(source)
})

test('pauses, resumes, and cancels a running transfer', async ({ page, workDir }) => {
  await switchUiMode(page, 'Advanced')
  const { source, destination } = makePaths(workDir)
  writeFileSync(join(source, 'large.bin'), Buffer.alloc(20 * 1024 * 1024, 8))
  await fillTransfer(page, source, destination)
  await page.getByRole('button', { name: 'More options' }).click()
  await page.getByLabel('Bandwidth limit').fill('512')
  await page.getByRole('button', { name: 'Start transfer' }).click()

  await page.waitForSelector('text=In progress', { timeout: 15_000 })
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByText('Paused', { exact: true })).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByText('Running', { exact: true })).toBeVisible({ timeout: 10_000 })

  await page.getByRole('button', { name: 'Cancel' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel transfer' }).click()
  await expect(page.getByText('Canceled', { exact: true })).toBeVisible({ timeout: 15_000 })
})

test('remembers the chosen interface mode across launches', async ({
  app,
  page,
  profileDir,
  cacheDir,
}) => {
  await switchUiMode(page, 'Advanced')
  await app.close()

  const second = await electron.launch({
    args: ['.', '--no-sandbox'],
    env: appEnv(profileDir, cacheDir),
  })
  try {
    const secondPage = await second.firstWindow()
    await secondPage.waitForSelector('h1')
    const modeGroup = secondPage.getByRole('group', { name: 'Interface mode' })
    await expect(modeGroup.getByRole('button', { name: 'Advanced', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(nav(secondPage, 'Schedules')).toBeVisible()
  } finally {
    await second.close()
  }
})

test('remembers the chosen language across launches', async ({
  app,
  page,
  profileDir,
  cacheDir,
}) => {
  await page.getByRole('button', { name: 'Arabic', exact: true }).click()
  await page.waitForFunction(
    () => document.documentElement.lang === 'ar' && document.documentElement.dir === 'rtl',
  )
  await app.close()

  const second = await electron.launch({
    args: ['.', '--no-sandbox'],
    env: appEnv(profileDir, cacheDir),
  })
  try {
    const secondPage = await second.firstWindow()
    await secondPage.waitForSelector('h1')
    expect(await secondPage.evaluate(() => document.documentElement.lang)).toBe('ar')
    await expect(secondPage.locator('h1')).toHaveText(ar.transfer.title)
  } finally {
    await second.close()
  }
})
