import { MAX_LABEL_LENGTH } from '../../shared/constants'
import type { PathValidationContext } from '../../shared/paths'
import { normalizeTransferRequest, validateTransferRequest } from '../../shared/transfers'
import type { JobSnapshot, Schedule, TransferRequest, TransferStartInput } from '../../shared/types'
import { AppError } from '../errors'
import type { JobManager } from './jobs'

export class TransferService {
  private readonly jobs: JobManager
  private readonly context: PathValidationContext

  constructor(jobs: JobManager, context: PathValidationContext) {
    this.jobs = jobs
    this.context = context
  }

  normalizeAndValidate(request: TransferRequest): TransferRequest {
    const normalized = normalizeTransferRequest(request, this.context)
    const issue = validateTransferRequest(normalized, this.context)
    if (issue) throw new AppError(issue.code)
    return normalized
  }

  start(input: TransferStartInput, options: { scheduled?: boolean } = {}): JobSnapshot {
    const request = this.normalizeAndValidate(input.request)
    const engine = this.jobs.getEngineInfo()
    if (!engine.available) throw new AppError('rsync_unavailable')
    if (!engine.supported) {
      throw new AppError('rsync_unsupported', { detail: engine.version })
    }

    const label = input.label?.trim() ? input.label.trim() : null
    if (label && label.length > MAX_LABEL_LENGTH) throw new AppError('label_too_long')

    return this.jobs.enqueue(request, {
      label,
      scheduled: options.scheduled ?? false,
    })
  }

  startScheduled(schedule: Schedule): JobSnapshot {
    return this.start({ request: schedule.request, label: schedule.label }, { scheduled: true })
  }
}
