import { createDefaultTransferOptions } from '@shared/defaults'
import type { PathValidationContext } from '@shared/paths'
import {
  normalizeTransferRequest,
  type ValidationIssue,
  validateTransferRequest,
} from '@shared/transfers'
import type { AppInfo, TransferRequest } from '@shared/types'

export const SIMPLE_TRANSFER_ACTIONS = ['copy', 'sync'] as const
export type SimpleTransferAction = (typeof SIMPLE_TRANSFER_ACTIONS)[number]

export function validationContext(appInfo: AppInfo): PathValidationContext {
  return { platform: appInfo.platform, homeDir: appInfo.homeDir }
}

export function isRequestComplete(request: TransferRequest): boolean {
  return request.source.trim().length > 0 && request.destination.trim().length > 0
}

export function getRequestIssue(
  request: TransferRequest,
  appInfo: AppInfo,
): ValidationIssue | null {
  const context = validationContext(appInfo)
  return validateTransferRequest(normalizeTransferRequest(request, context), context)
}

export function isRequestReady(request: TransferRequest, appInfo: AppInfo): boolean {
  return isRequestComplete(request) && getRequestIssue(request, appInfo) === null
}

/**
 * Simple mode intentionally ignores the fine-tuned options saved in the
 * advanced draft. Copy keeps other destination files; Sync maps to mirror.
 */
export function createSimpleTransferRequest(
  source: string,
  destination: string,
  action: SimpleTransferAction,
): TransferRequest {
  return {
    source,
    destination,
    options: {
      ...createDefaultTransferOptions(),
      mode: action === 'sync' ? 'mirror' : 'copy',
    },
  }
}
