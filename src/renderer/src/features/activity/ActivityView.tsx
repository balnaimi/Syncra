import { PageHeader } from '@renderer/components/layout/PageHeader'
import { Button } from '@renderer/components/ui/Button'
import { EmptyState } from '@renderer/components/ui/EmptyState'
import { sortJobs, useJobsStore } from '@renderer/stores/jobs'
import { useUiStore } from '@renderer/stores/ui'
import { isTerminalJobStatus, type JobSnapshot } from '@shared/types'
import { Activity, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { JobCard } from './JobCard'

function Section({ title, jobs }: { title: string; jobs: JobSnapshot[] }) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline gap-2">
        <h2 className="eyebrow">{title}</h2>
        <span className="text-[11px] text-ink-3">{jobs.length}</span>
      </div>
      <div className="space-y-3">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>
    </section>
  )
}

export function ActivityView() {
  const { t } = useTranslation()
  const jobs = useJobsStore((state) => state.jobs)
  const setView = useUiStore((state) => state.setView)

  const ordered = sortJobs(jobs)
  const inProgress = ordered.filter(
    (job) => !isTerminalJobStatus(job.status) && job.status !== 'queued',
  )
  const queued = ordered.filter((job) => job.status === 'queued')
  const finished = ordered.filter((job) => isTerminalJobStatus(job.status))
  const hasActive = inProgress.length > 0 || queued.length > 0

  return (
    <div className="page-enter">
      <PageHeader
        title={t('activity.title')}
        subtitle={t('activity.subtitle')}
        actions={
          <Button
            variant="primary"
            icon={<Plus className="size-4" />}
            onClick={() => setView('transfer')}
          >
            {t('activity.emptyAction')}
          </Button>
        }
      />

      <div className="space-y-8">
        {!hasActive && finished.length === 0 && (
          <EmptyState
            icon={<Activity className="size-6" aria-hidden="true" />}
            title={t('activity.emptyTitle')}
            description={t('activity.emptyBody')}
            action={
              <Button
                variant="secondary"
                icon={<Plus className="size-4" />}
                onClick={() => setView('transfer')}
              >
                {t('activity.emptyAction')}
              </Button>
            }
          />
        )}

        {inProgress.length > 0 && (
          <Section title={t('activity.sections.active')} jobs={inProgress} />
        )}
        {queued.length > 0 && <Section title={t('activity.sections.queue')} jobs={queued} />}
        {finished.length > 0 && <Section title={t('activity.sections.finished')} jobs={finished} />}
      </div>
    </div>
  )
}
