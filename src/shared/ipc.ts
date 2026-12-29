export const IPC = {
  appInfo: 'syncra:app:info',
  appLocale: 'syncra:app:locale',
  appCheckUpdates: 'syncra:app:check-updates',
  appInstallUpdate: 'syncra:app:install-update',
  appOpenExternal: 'syncra:app:open-external',
  appOpenDataFolder: 'syncra:app:open-data-folder',
  appQuit: 'syncra:app:quit',

  settingsGet: 'syncra:settings:get',
  settingsUpdate: 'syncra:settings:update',
  autoStartGet: 'syncra:settings:get-auto-start',
  autoStartSet: 'syncra:settings:set-auto-start',

  dialogSelectPath: 'syncra:dialog:select-path',
  engineInfo: 'syncra:engine:info',

  transferStart: 'syncra:transfer:start',
  transferCancel: 'syncra:transfer:cancel',
  transferPause: 'syncra:transfer:pause',
  transferResume: 'syncra:transfer:resume',
  transferRetry: 'syncra:transfer:retry',
  transferList: 'syncra:transfer:list',
  transferEvent: 'syncra:transfer:event',

  historyList: 'syncra:history:list',
  historyClear: 'syncra:history:clear',
  historyExportCsv: 'syncra:history:export-csv',

  presetsList: 'syncra:presets:list',
  presetsSave: 'syncra:presets:save',
  presetsRemove: 'syncra:presets:remove',

  schedulesList: 'syncra:schedules:list',
  schedulesCreate: 'syncra:schedules:create',
  schedulesUpdate: 'syncra:schedules:update',
  schedulesRemove: 'syncra:schedules:remove',
  schedulesSetEnabled: 'syncra:schedules:set-enabled',
  schedulesRunNow: 'syncra:schedules:run-now',
  schedulesChanged: 'syncra:schedules:changed',

  navigate: 'syncra:navigate',
} as const
