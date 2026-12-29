import type { JobProgress, PublicSettings, TransferOptions, TransferRequest } from './types'

export function createDefaultTransferOptions(): TransferOptions {
  return {
    mode: 'copy',
    conflict: 'overwrite',
    checksum: false,
    verifyAfter: false,
    dryRun: false,
    followSymlinks: false,
    compress: false,
    bandwidthLimitKbps: null,
    excludePatterns: [],
    sshCommand: null,
  }
}

export function createEmptyProgress(): JobProgress {
  return {
    percent: null,
    bytesTransferred: 0,
    speedBytesPerSec: null,
    etaSeconds: null,
    currentFile: null,
    filesTransferred: 0,
  }
}

export function createDefaultTransferRequest(): TransferRequest {
  return {
    source: '',
    destination: '',
    options: createDefaultTransferOptions(),
  }
}

export const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  language: 'en',
  theme: 'system',
  closeBehavior: 'background',
  notifications: true,
  autoUpdate: true,
  uiMode: 'simple',
}
