import i18n from '@renderer/i18n'
import { api } from '@renderer/lib/api'
import { messageForApiError } from '@renderer/lib/errors'
import { useHistoryStore } from '@renderer/stores/history'
import { useToastStore } from '@renderer/stores/toast'
import { isTerminalJobStatus, type JobEvent, type JobSnapshot, type JobStatus } from '@shared/types'
import { create } from 'zustand'

interface JobsState {
  jobs: Record<string, JobSnapshot>
  load: () => Promise<void>
  upsert: (job: JobSnapshot) => void
  applyEvent: (event: JobEvent) => void
  pause: (id: string) => Promise<void>
  resume: (id: string) => Promise<void>
  cancel: (id: string) => Promise<void>
  retry: (id: string) => Promise<void>
}

function statusRank(status: JobStatus): number {
  if (status === 'running') return 1
  if (status === 'paused') return 1
  if (status === 'verifying') return 2
  if (status === 'canceling') return 3
  if (status === 'queued') return 0
  return 4
}

function mergeJob(current: JobSnapshot | undefined, next: JobSnapshot): JobSnapshot {
  if (!current) return next
  if (isTerminalJobStatus(current.status) && !isTerminalJobStatus(next.status)) return current
  if (statusRank(current.status) > statusRank(next.status)) return current
  if (
    current.status === 'running' &&
    next.status === 'running' &&
    current.progress.bytesTransferred > next.progress.bytesTransferred
  ) {
    return current
  }
  return next
}

export function sortJobs(jobs: Record<string, JobSnapshot>): JobSnapshot[] {
  const rank = (status: JobStatus): number => {
    if (status === 'running') return 0
    if (status === 'verifying') return 1
    if (status === 'canceling') return 2
    if (status === 'paused') return 3
    if (status === 'queued') return 4
    return 5
  }

  return Object.values(jobs).sort((a, b) => {
    const difference = rank(a.status) - rank(b.status)
    if (difference !== 0) return difference
    if (a.status === 'queued') {
      return (a.queuePosition ?? 0) - (b.queuePosition ?? 0)
    }
    if (isTerminalJobStatus(a.status) && isTerminalJobStatus(b.status)) {
      return (b.finishedAt ?? 0) - (a.finishedAt ?? 0)
    }
    return a.queuedAt - b.queuedAt
  })
}

export function countActiveJobs(jobs: Record<string, JobSnapshot>): number {
  return Object.values(jobs).filter((job) => !isTerminalJobStatus(job.status)).length
}

function showActionError(error: unknown): void {
  useToastStore.getState().add({
    variant: 'error',
    title: i18n.t('toast.actionFailed'),
    description: messageForApiError(error),
  })
}

export const useJobsStore = create<JobsState>((set, get) => ({
  jobs: {},

  load: async () => {
    try {
      const list = await api.transfers.list()
      set((state) => {
        const next = { ...state.jobs }
        const listed = new Set<string>()
        for (const job of list) {
          listed.add(job.id)
          next[job.id] = mergeJob(next[job.id], job)
        }
        for (const [id, job] of Object.entries(next)) {
          if (!listed.has(id) && isTerminalJobStatus(job.status)) delete next[id]
        }
        return { jobs: next }
      })
    } catch (error) {
      useToastStore.getState().add({
        variant: 'error',
        title: i18n.t('toast.loadFailed'),
        description: messageForApiError(error),
      })
    }
  },

  upsert: (job) => {
    set((state) => ({
      jobs: { ...state.jobs, [job.id]: mergeJob(state.jobs[job.id], job) },
    }))
  },

  applyEvent: (event) => {
    if (event.type === 'removed') {
      set((state) => {
        const next = { ...state.jobs }
        delete next[event.id]
        return { jobs: next }
      })
      return
    }

    const current = get().jobs[event.job.id]
    const merged = mergeJob(current, event.job)
    set((state) => ({
      jobs: { ...state.jobs, [event.job.id]: merged },
    }))
    if (
      isTerminalJobStatus(event.job.status) &&
      (!current || !isTerminalJobStatus(current.status))
    ) {
      void useHistoryStore.getState().load()
    }
  },

  pause: async (id) => {
    try {
      await api.transfers.pause(id)
    } catch (error) {
      showActionError(error)
    }
  },

  resume: async (id) => {
    try {
      await api.transfers.resume(id)
    } catch (error) {
      showActionError(error)
    }
  },

  cancel: async (id) => {
    try {
      await api.transfers.cancel(id)
    } catch (error) {
      showActionError(error)
    }
  },

  retry: async (id) => {
    try {
      const job = await api.transfers.retry(id)
      get().upsert(job)
    } catch (error) {
      showActionError(error)
    }
  },
}))
