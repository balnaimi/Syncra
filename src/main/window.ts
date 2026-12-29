import { BrowserWindow, nativeTheme, shell } from 'electron'
import type { ThemePreference } from '../shared/types'

const LIGHT_BACKGROUND = '#f4f6fb'
const DARK_BACKGROUND = '#070a13'

export interface MainWindowOptions {
  preloadPath: string
  iconPath: string | null
  rendererUrl: string | undefined
  rendererFile: string
  theme: ThemePreference
  devTools: boolean
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function resolveWindowBackground(theme: ThemePreference): string {
  const dark = theme === 'dark' || (theme === 'system' && nativeTheme.shouldUseDarkColors)
  return dark ? DARK_BACKGROUND : LIGHT_BACKGROUND
}

export function createMainWindow(options: MainWindowOptions): BrowserWindow {
  const window = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    center: true,
    title: 'Syncra',
    backgroundColor: resolveWindowBackground(options.theme),
    autoHideMenuBar: true,
    ...(options.iconPath ? { icon: options.iconPath } : {}),
    webPreferences: {
      preload: options.preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: options.devTools,
      navigateOnDragDrop: false,
      // Keep the renderer responsive while transfers run in the background.
      backgroundThrottling: false,
    },
  })

  window.webContents.session.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === 'clipboard-sanitized-write')
  })

  window.webContents.setWindowOpenHandler((details) => {
    if (isHttpUrl(details.url)) {
      void shell.openExternal(details.url)
    }
    return { action: 'deny' }
  })

  window.webContents.on('will-navigate', (event, url) => {
    if (url === window.webContents.getURL()) return
    event.preventDefault()
    if (isHttpUrl(url)) void shell.openExternal(url)
  })

  if (options.rendererUrl) {
    void window.loadURL(options.rendererUrl).catch((error) => {
      console.error('Failed to load the renderer URL', error)
    })
  } else {
    void window.loadFile(options.rendererFile).catch((error) => {
      console.error('Failed to load the renderer file', error)
    })
  }

  return window
}

export function applyWindowBackground(window: BrowserWindow, theme: ThemePreference): void {
  if (window.isDestroyed()) return
  window.setBackgroundColor(resolveWindowBackground(theme))
}
