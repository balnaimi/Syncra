import { Menu, type MenuItemConstructorOptions, shell } from 'electron'
import { ISSUES_URL, REPOSITORY_URL } from '../shared/constants'
import type { AppView } from '../shared/types'
import type { MainI18n } from './services/i18n'

export interface ApplicationMenuOptions {
  i18n: MainI18n
  isDev: boolean
  onNavigate: (view: AppView) => void
}

export function buildApplicationMenu(options: ApplicationMenuOptions): void {
  const { i18n, isDev, onNavigate } = options
  const template: MenuItemConstructorOptions[] = []

  if (process.platform === 'darwin') {
    template.push({ role: 'appMenu' })
  }

  template.push({
    label: i18n.t('menu.file'),
    submenu: [
      {
        label: i18n.t('menu.newTransfer'),
        accelerator: 'CmdOrCtrl+N',
        click: () => onNavigate('transfer'),
      },
      {
        label: i18n.t('menu.settings'),
        accelerator: 'CmdOrCtrl+,',
        click: () => onNavigate('settings'),
      },
      { type: 'separator' },
      { role: 'quit', label: i18n.t('menu.quit') },
    ],
  })

  template.push({
    label: i18n.t('menu.edit'),
    submenu: [
      { role: 'undo', label: i18n.t('menu.undo') },
      { role: 'redo', label: i18n.t('menu.redo') },
      { type: 'separator' },
      { role: 'cut', label: i18n.t('menu.cut') },
      { role: 'copy', label: i18n.t('menu.copy') },
      { role: 'paste', label: i18n.t('menu.paste') },
      { role: 'selectAll', label: i18n.t('menu.selectAll') },
    ],
  })

  const viewItems: MenuItemConstructorOptions[] = []
  if (isDev) {
    viewItems.push(
      { role: 'reload', label: i18n.t('menu.reload') },
      { role: 'toggleDevTools', label: i18n.t('menu.toggleDevTools') },
      { type: 'separator' },
    )
  }
  viewItems.push({ role: 'togglefullscreen', label: i18n.t('menu.fullscreen') })
  template.push({ label: i18n.t('menu.view'), submenu: viewItems })

  template.push({
    label: i18n.t('menu.window'),
    submenu: [
      { role: 'minimize', label: i18n.t('menu.minimize') },
      { role: 'close', label: i18n.t('menu.close') },
    ],
  })

  template.push({
    label: i18n.t('menu.help'),
    submenu: [
      {
        label: i18n.t('menu.guide'),
        click: () => onNavigate('guide'),
      },
      { type: 'separator' },
      {
        label: i18n.t('menu.github'),
        click: () => void shell.openExternal(REPOSITORY_URL),
      },
      {
        label: i18n.t('menu.reportIssue'),
        click: () => void shell.openExternal(ISSUES_URL),
      },
    ],
  })

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
