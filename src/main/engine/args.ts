import { hasRemoteEndpoint } from '../../shared/transfers'
import type { TransferRequest } from '../../shared/types'

const BASE_ARGS = ['--protect-args', '--no-motd']

function appendCommonFilters(args: string[], request: TransferRequest): void {
  const { options } = request

  if (options.followSymlinks) args.push('-L')
  for (const pattern of options.excludePatterns) {
    if (pattern) args.push(`--exclude=${pattern}`)
  }
  if (options.sshCommand) args.push('-e', options.sshCommand)
}

export function buildTransferArgs(request: TransferRequest): string[] {
  const { options } = request
  const args = [
    '-a',
    '--partial',
    '--no-inc-recursive',
    '--info=progress2,stats2',
    '--out-format=%i|%n',
    ...BASE_ARGS,
  ]

  appendCommonFilters(args, request)

  if (options.checksum) args.push('--checksum')
  if (options.dryRun) args.push('--dry-run')
  if (options.mode === 'mirror') args.push('--delete')
  if (options.mode === 'move') args.push('--remove-source-files')

  switch (options.conflict) {
    case 'skip':
      args.push('--ignore-existing')
      break
    case 'rename':
      args.push('--backup', '--suffix=.syncra-backup')
      break
    case 'update':
      args.push('--update')
      break
    default:
      break
  }

  if (options.compress && hasRemoteEndpoint(request)) args.push('-z')
  if (options.bandwidthLimitKbps !== null) {
    args.push(`--bwlimit=${options.bandwidthLimitKbps}`)
  }

  args.push('--', request.source, request.destination)
  return args
}

export function buildVerifyArgs(request: TransferRequest): string[] {
  const args = [
    '-a',
    '--checksum',
    '--dry-run',
    '--itemize-changes',
    '--out-format=%i|%n',
    '--info=none',
    ...BASE_ARGS,
  ]

  appendCommonFilters(args, request)
  if (request.options.mode === 'mirror') args.push('--delete')

  args.push('--', request.source, request.destination)
  return args
}
