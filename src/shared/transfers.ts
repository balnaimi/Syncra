import {
  MAX_BANDWIDTH_KBPS,
  MAX_EXCLUDE_PATTERN_LENGTH,
  MAX_TRANSFER_EXCLUDES,
  MAX_TRANSFER_PATH_LENGTH,
} from './constants'
import {
  expandTilde,
  isAbsoluteLocalPath,
  isPathInside,
  isRemotePath,
  normalizeForComparison,
  type PathValidationContext,
} from './paths'
import type { TransferMode, TransferOptions, TransferRequest } from './types'

export { createEmptyProgress } from './defaults'

export interface ValidationIssue {
  code: string
}

export function isVerifySupported(options: TransferOptions): boolean {
  return options.mode !== 'move' && options.conflict === 'overwrite' && !options.dryRun
}

export function isDestructiveMode(mode: TransferMode): boolean {
  return mode === 'mirror' || mode === 'move'
}

export function hasRemoteEndpoint(request: TransferRequest): boolean {
  return isRemotePath(request.source) || isRemotePath(request.destination)
}

export function normalizeTransferRequest(
  request: TransferRequest,
  context: PathValidationContext,
): TransferRequest {
  const excludePatterns = Array.from(
    new Set(
      request.options.excludePatterns
        .map((pattern) => pattern.trim())
        .filter((pattern) => pattern.length > 0),
    ),
  )
  const sshCommand = request.options.sshCommand?.trim()

  return {
    source: expandTilde(request.source, context),
    destination: expandTilde(request.destination, context),
    options: {
      ...request.options,
      bandwidthLimitKbps: request.options.bandwidthLimitKbps,
      excludePatterns,
      sshCommand: sshCommand ? sshCommand : null,
    },
  }
}

export function validateTransferRequest(
  request: TransferRequest,
  context: PathValidationContext,
): ValidationIssue | null {
  const source = expandTilde(request.source, context)
  const destination = expandTilde(request.destination, context)

  if (!source) return { code: 'source_required' }
  if (!destination) return { code: 'destination_required' }

  if (source.length > MAX_TRANSFER_PATH_LENGTH) return { code: 'source_too_long' }
  if (destination.length > MAX_TRANSFER_PATH_LENGTH) return { code: 'destination_too_long' }

  const sourceRemote = isRemotePath(source)
  const destinationRemote = isRemotePath(destination)

  if (!sourceRemote && !isAbsoluteLocalPath(source, context.platform)) {
    return { code: 'source_not_absolute' }
  }
  if (!destinationRemote && !isAbsoluteLocalPath(destination, context.platform)) {
    return { code: 'destination_not_absolute' }
  }

  if (
    normalizeForComparison(source, context.platform) ===
    normalizeForComparison(destination, context.platform)
  ) {
    return { code: 'same_path' }
  }

  if (!sourceRemote && !destinationRemote) {
    if (
      isPathInside(destination, source, context.platform) ||
      isPathInside(source, destination, context.platform)
    ) {
      return { code: 'nested_path' }
    }
  }

  if (request.options.verifyAfter && !isVerifySupported(request.options)) {
    return { code: 'verify_unsupported' }
  }

  const bandwidth = request.options.bandwidthLimitKbps
  if (
    bandwidth !== null &&
    (!Number.isInteger(bandwidth) || bandwidth < 1 || bandwidth > MAX_BANDWIDTH_KBPS)
  ) {
    return { code: 'invalid_bandwidth' }
  }

  if (request.options.sshCommand) {
    const sshCommand = request.options.sshCommand
    if (sshCommand.length > 400 || /[\r\n]/.test(sshCommand)) {
      return { code: 'invalid_ssh_command' }
    }
  }

  if (request.options.excludePatterns.length > MAX_TRANSFER_EXCLUDES) {
    return { code: 'too_many_excludes' }
  }
  for (const pattern of request.options.excludePatterns) {
    if (pattern.length > MAX_EXCLUDE_PATTERN_LENGTH) return { code: 'exclude_too_long' }
    if (/[\r\n]/.test(pattern)) return { code: 'invalid_exclude_pattern' }
  }

  return null
}
