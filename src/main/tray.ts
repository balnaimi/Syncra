import { Menu, nativeImage, Tray } from 'electron'
import type { MainI18n } from './services/i18n'

export interface TrayOptions {
  imagePath: string
  i18n: MainI18n
  onOpen: () => void
  onNewTransfer: () => void
  onQuit: () => void
}

export interface TrayController {
  rebuild(): void
  destroy(): void
  hasTray(): boolean
}

function buildTrayMenu(options: TrayOptions): Menu {
  const { i18n } = options
  return Menu.buildFromTemplate([
    { label: i18n.t('tray.open'), click: options.onOpen },
    { label: i18n.t('tray.newTransfer'), click: options.onNewTransfer },
    { type: 'separator' },
    { label: i18n.t('tray.quit'), click: options.onQuit },
  ])
}

export function createTray(options: TrayOptions): TrayController {
  let tray: Tray | null = null
  try {
    const image = nativeImage.createFromPath(options.imagePath)
    if (!image.isEmpty()) {
      tray = new Tray(image)
      tray.setToolTip('Syncra')
      tray.setContextMenu(buildTrayMenu(options))
      tray.on('click', options.onOpen)
      tray.on('double-click', options.onOpen)
    }
  } catch {
    tray = null
  }

  return {
    rebuild: () => {
      if (!tray) return
      tray.setContextMenu(buildTrayMenu(options))
    },
    destroy: () => {
      tray?.destroy()
      tray = null
    },
    hasTray: () => tray !== null,
  }
}
