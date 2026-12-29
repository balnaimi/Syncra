import { contextBridge, type IpcRendererEvent, ipcRenderer, webUtils } from 'electron'
import type { SyncraBridge } from '../shared/api'
import { IPC } from '../shared/ipc'
import type { AppView, JobEvent, ScheduleView } from '../shared/types'

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, payload: T): void => {
    callback(payload)
  }
  ipcRenderer.on(channel, listener)
  return () => {
    ipcRenderer.removeListener(channel, listener)
  }
}

const bridge: SyncraBridge = {
  app: {
    info: () => ipcRenderer.invoke(IPC.appInfo),
    locale: (language) => ipcRenderer.invoke(IPC.appLocale, language),
    checkUpdates: () => ipcRenderer.invoke(IPC.appCheckUpdates),
    installUpdate: () => ipcRenderer.invoke(IPC.appInstallUpdate),
    openExternal: (url) => ipcRenderer.invoke(IPC.appOpenExternal, url),
    openDataFolder: () => ipcRenderer.invoke(IPC.appOpenDataFolder),
    quit: () => ipcRenderer.invoke(IPC.appQuit),
  },
  settings: {
    get: () => ipcRenderer.invoke(IPC.settingsGet),
    update: (patch) => ipcRenderer.invoke(IPC.settingsUpdate, patch),
    getAutoStart: () => ipcRenderer.invoke(IPC.autoStartGet),
    setAutoStart: (enabled) => ipcRenderer.invoke(IPC.autoStartSet, enabled),
  },
  dialog: {
    selectPath: (kind) => ipcRenderer.invoke(IPC.dialogSelectPath, kind),
  },
  engine: {
    info: () => ipcRenderer.invoke(IPC.engineInfo),
  },
  transfers: {
    start: (input) => ipcRenderer.invoke(IPC.transferStart, input),
    cancel: (id) => ipcRenderer.invoke(IPC.transferCancel, id),
    pause: (id) => ipcRenderer.invoke(IPC.transferPause, id),
    resume: (id) => ipcRenderer.invoke(IPC.transferResume, id),
    retry: (id) => ipcRenderer.invoke(IPC.transferRetry, id),
    list: () => ipcRenderer.invoke(IPC.transferList),
    onEvent: (callback: (event: JobEvent) => void) => subscribe(IPC.transferEvent, callback),
  },
  history: {
    list: () => ipcRenderer.invoke(IPC.historyList),
    clear: () => ipcRenderer.invoke(IPC.historyClear),
    exportCsv: () => ipcRenderer.invoke(IPC.historyExportCsv),
  },
  presets: {
    list: () => ipcRenderer.invoke(IPC.presetsList),
    save: (input) => ipcRenderer.invoke(IPC.presetsSave, input),
    remove: (id) => ipcRenderer.invoke(IPC.presetsRemove, id),
  },
  schedules: {
    list: () => ipcRenderer.invoke(IPC.schedulesList),
    create: (input) => ipcRenderer.invoke(IPC.schedulesCreate, input),
    update: (id, input) => ipcRenderer.invoke(IPC.schedulesUpdate, { id, input }),
    remove: (id) => ipcRenderer.invoke(IPC.schedulesRemove, id),
    setEnabled: (id, enabled) => ipcRenderer.invoke(IPC.schedulesSetEnabled, { id, enabled }),
    runNow: (id) => ipcRenderer.invoke(IPC.schedulesRunNow, id),
    onChanged: (callback: (schedules: ScheduleView[]) => void) =>
      subscribe(IPC.schedulesChanged, callback),
  },
  navigation: {
    onNavigate: (callback: (view: AppView) => void) => subscribe(IPC.navigate, callback),
  },
  files: {
    pathForFile: (file) =>
      webUtils.getPathForFile(file as Parameters<typeof webUtils.getPathForFile>[0]),
  },
}

contextBridge.exposeInMainWorld('syncra', bridge)
