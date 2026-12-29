import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { app, type BrowserWindow, dialog, Notification, nativeTheme, net } from 'electron'
import { APP_NAME } from '../shared/constants'
import { IPC } from '../shared/ipc'
import type { AppView, JobSnapshot, PublicSettings, Schedule } from '../shared/types'
import { RsyncEngine } from './engine/engine'
import { isAppError } from './errors'
import { registerIpcHandlers } from './ipc'
import { buildApplicationMenu } from './menu'
import { AutoStartService } from './services/autostart'
import { HistoryService } from './services/history'
import { MainI18n, resolveLocaleDir } from './services/i18n'
import { JobManager } from './services/jobs'
import { createFileLogger, type Logger, nullLogger } from './services/logger'
import { PresetsService } from './services/presets'
import { SchedulerService } from './services/scheduler'
import { SettingsService } from './services/settings'
import { TransferService } from './services/transfers'
import { UpdatesService } from './services/updates'
import { createTray, type TrayController } from './tray'
import { applyWindowBackground, createMainWindow } from './window'

let mainWindow: BrowserWindow | null = null
let trayController: TrayController | null = null
let isQuitting = false
let logger: Logger = nullLogger

const startHidden = process.argv.includes('--hidden')

function showMainWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

function navigateTo(view: AppView): void {
  showMainWindow()
  if (!mainWindow || mainWindow.isDestroyed()) return
  mainWindow.webContents.send(IPC.navigate, view)
}

process.on('uncaughtException', (error) => {
  logger.error('uncaughtException', error)
})

process.on('unhandledRejection', (reason) => {
  logger.error('unhandledRejection', reason)
})

app.setName(APP_NAME)
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('ozone-platform-hint', 'auto')
}

const hasSingleInstanceLock = app.requestSingleInstanceLock()

if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    showMainWindow()
  })

  app
    .whenReady()
    .then(bootstrap)
    .catch((error: unknown) => {
      logger.error('Startup failed', error)
      dialog.showErrorBox(APP_NAME, error instanceof Error ? error.message : String(error))
      app.quit()
    })
}

async function bootstrap(): Promise<void> {
  app.setAppUserModelId('com.balnaimi.syncra')

  const userDataDir = app.getPath('userData')
  logger = createFileLogger(join(userDataDir, 'syncra.log'), {
    mirrorToConsole: !app.isPackaged,
  })
  logger.info(`Starting ${APP_NAME} ${app.getVersion()} on ${process.platform} ${process.arch}`)

  const settingsService = new SettingsService(join(userDataDir, 'settings.json'), logger)
  const currentSettings = settingsService.get()

  const localeDir = resolveLocaleDir({
    appPath: app.getAppPath(),
    resourcesPath: process.resourcesPath,
    isPackaged: app.isPackaged,
    devFallback: join(__dirname, '../../locales'),
  })
  const i18n = new MainI18n(localeDir, logger)
  await i18n.init(currentSettings.language)

  nativeTheme.themeSource = currentSettings.theme

  const historyService = new HistoryService(join(userDataDir, 'history.json'), logger)
  const presetsService = new PresetsService(join(userDataDir, 'presets.json'), logger)
  const autoStartService = new AutoStartService({
    supported: process.platform === 'linux' && app.isPackaged,
    execPath: process.env.APPIMAGE || process.execPath,
  })

  const engine = new RsyncEngine({
    platform: process.platform,
    resourcesPath: process.resourcesPath,
    appPath: app.getAppPath(),
    env: process.env,
  })

  const sendToWindow = (channel: string, payload: unknown): void => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    mainWindow.webContents.send(channel, payload)
  }

  const activeNotifications = new Set<Notification>()
  const showNotification = (title: string, body: string, view?: AppView): void => {
    if (!settingsService.get().notifications) return
    if (!Notification.isSupported()) return
    const notification = new Notification({ title, body })
    activeNotifications.add(notification)
    notification.on('close', () => activeNotifications.delete(notification))
    notification.on('click', () => {
      activeNotifications.delete(notification)
      if (view) navigateTo(view)
      else showMainWindow()
    })
    notification.show()
  }

  const notifyBackground = (): void => {
    if (settingsService.wasBackgroundNotified()) return
    settingsService.markBackgroundNotified()
    showNotification(
      i18n.t('notifications.background.title'),
      i18n.t('notifications.background.body'),
    )
  }

  const notifyTransfer = (job: JobSnapshot): void => {
    if (!settingsService.get().notifications) return
    const focused =
      Boolean(mainWindow) &&
      !mainWindow?.isDestroyed() &&
      Boolean(mainWindow?.isFocused()) &&
      !mainWindow?.isMinimized()
    if (!job.scheduled && focused) return

    const status = job.result?.status ?? job.status
    if (status !== 'completed' && status !== 'failed' && status !== 'canceled') return
    const statusTitle = i18n.t(`notifications.transfer.${status}.title`)
    const title = job.scheduled
      ? i18n.t('notifications.scheduled.title', { status: statusTitle })
      : statusTitle
    const count = job.result?.filesTransferred ?? 0
    const body = i18n.t('notifications.transfer.body', {
      source: job.request.source,
      destination: job.request.destination,
      count,
    })
    showNotification(title, body, 'activity')
  }

  const notifyScheduleStartFailure = (schedule: Schedule, error: unknown): void => {
    const code = isAppError(error) ? error.code : 'internal_error'
    const message = i18n.exists(`errors.${code}`) ? i18n.t(`errors.${code}`) : code
    showNotification(
      i18n.t('notifications.scheduleStartFailed.title'),
      i18n.t('notifications.scheduleStartFailed.body', {
        label: schedule.label,
        message,
      }),
      'schedules',
    )
  }

  const jobs = new JobManager({
    engine,
    history: historyService,
    logger,
    emit: (event) => sendToWindow(IPC.transferEvent, event),
    onTerminal: notifyTransfer,
  })

  const transfers = new TransferService(jobs, {
    platform: process.platform,
    homeDir: homedir(),
  })

  const schedules = new SchedulerService({
    filePath: join(userDataDir, 'schedules.json'),
    logger,
    onRun: (schedule) => transfers.startScheduled(schedule),
    onChanged: (views) => sendToWindow(IPC.schedulesChanged, views),
    onRunError: notifyScheduleStartFailure,
  })

  const updates = new UpdatesService({
    currentVersion: app.getVersion(),
    logger,
    fetchImpl: (input, init) => net.fetch(input instanceof URL ? input.href : input, init),
    platform: process.platform,
    isPackaged: app.isPackaged,
    appImagePath: process.env.APPIMAGE ?? null,
    arch: process.arch,
  })

  const resourceRoot = app.isPackaged ? process.resourcesPath : join(app.getAppPath(), 'resources')
  const iconPath = existsSync(join(resourceRoot, 'icon.png'))
    ? join(resourceRoot, 'icon.png')
    : null
  const trayIconPath = existsSync(join(resourceRoot, 'tray.png'))
    ? join(resourceRoot, 'tray.png')
    : iconPath

  trayController =
    trayIconPath !== null
      ? createTray({
          imagePath: trayIconPath,
          i18n,
          onOpen: showMainWindow,
          onNewTransfer: () => navigateTo('transfer'),
          onQuit: () => app.quit(),
        })
      : null

  const applySettings = async (previous: PublicSettings, next: PublicSettings): Promise<void> => {
    if (previous.language !== next.language) {
      await i18n.setLanguage(next.language)
      trayController?.rebuild()
      buildApplicationMenu({
        i18n,
        isDev: !app.isPackaged,
        onNavigate: navigateTo,
      })
    }
    if (previous.theme !== next.theme) {
      nativeTheme.themeSource = next.theme
      if (mainWindow) applyWindowBackground(mainWindow, next.theme)
    }
  }

  registerIpcHandlers({
    i18n,
    settings: settingsService,
    autoStart: autoStartService,
    jobs,
    transfers,
    history: historyService,
    presets: presetsService,
    schedules,
    updates,
    logger,
    dataDir: userDataDir,
    getWindow: () => mainWindow,
    onSettingsChanged: applySettings,
  })

  const handleWindowClose = async (): Promise<void> => {
    const behavior = settingsService.get().closeBehavior

    if (behavior === 'quit') {
      isQuitting = true
      app.quit()
      return
    }

    if (behavior === 'ask') {
      const options = {
        type: 'question' as const,
        buttons: [
          i18n.t('dialog.close.background'),
          i18n.t('dialog.close.quit'),
          i18n.t('dialog.close.cancel'),
        ],
        defaultId: 0,
        cancelId: 2,
        title: i18n.t('dialog.close.title'),
        message: i18n.t('dialog.close.message'),
        detail: i18n.t('dialog.close.detail'),
      }
      const result =
        mainWindow && !mainWindow.isDestroyed()
          ? await dialog.showMessageBox(mainWindow, options)
          : await dialog.showMessageBox(options)
      if (result.response === 1) {
        isQuitting = true
        app.quit()
        return
      }
      if (result.response === 2) return
    }

    if (!mainWindow || mainWindow.isDestroyed()) return
    if (trayController?.hasTray()) mainWindow.hide()
    else mainWindow.minimize()
    notifyBackground()
  }

  const createWindow = (hidden: boolean): void => {
    mainWindow = createMainWindow({
      preloadPath: join(__dirname, '../preload/index.js'),
      iconPath,
      rendererUrl: app.isPackaged ? undefined : process.env.ELECTRON_RENDERER_URL,
      rendererFile: join(__dirname, '../renderer/index.html'),
      theme: settingsService.get().theme,
      devTools: !app.isPackaged || process.argv.includes('--devtools'),
    })

    const window = mainWindow
    window.on('ready-to-show', () => {
      if (hidden && trayController?.hasTray()) return
      window.show()
      window.focus()
    })

    window.on('close', (event) => {
      if (isQuitting) return
      event.preventDefault()
      void handleWindowClose()
    })

    window.on('closed', () => {
      if (mainWindow === window) mainWindow = null
    })
  }

  createWindow(startHidden)

  buildApplicationMenu({
    i18n,
    isDev: !app.isPackaged,
    onNavigate: navigateTo,
  })

  nativeTheme.on('updated', () => {
    if (settingsService.get().theme === 'system' && mainWindow && !mainWindow.isDestroyed()) {
      applyWindowBackground(mainWindow, 'system')
    }
  })

  app.on('activate', () => {
    if (!mainWindow) createWindow(false)
    else showMainWindow()
  })

  app.on('before-quit', () => {
    isQuitting = true
    jobs.cancelAll()
    schedules.dispose()
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
