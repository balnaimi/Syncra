import { PageHeader } from '@renderer/components/layout/PageHeader'
import { Button } from '@renderer/components/ui/Button'
import { useAppStore } from '@renderer/stores/app'
import { useUiStore } from '@renderer/stores/ui'
import { CONFLICT_POLICIES, TRANSFER_MODES } from '@shared/types'
import {
  ArrowLeftRight,
  CalendarClock,
  Files,
  LifeBuoy,
  Network,
  Play,
  RefreshCw,
  Rocket,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface GuideItem {
  title: string
  body: string
}

const VERIFY_OPTIONS = ['checksum', 'verifyAfter', 'dryRun'] as const

function GuideSection({
  icon,
  title,
  intro,
  children,
}: {
  icon: ReactNode
  title: string
  intro: string
  children: ReactNode
}) {
  return (
    <section className="panel h-full p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface-2 text-ink-2">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-ink">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-ink-3">{intro}</p>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function GuideItems({ items }: { items: GuideItem[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.title} className="rounded-xl border border-line bg-surface-2/50 p-3">
          <p className="text-sm font-medium text-ink">{item.title}</p>
          <p className="mt-1 text-xs leading-5 text-ink-3">{item.body}</p>
        </li>
      ))}
    </ul>
  )
}

export function GuideView() {
  const { t } = useTranslation()
  const uiMode = useAppStore((state) => state.settings?.uiMode ?? 'simple')
  const setUiMode = useAppStore((state) => state.setUiMode)
  const setView = useUiStore((state) => state.setView)

  const nextMode = uiMode === 'simple' ? 'advanced' : 'simple'
  const nextModeName = t(nextMode === 'simple' ? 'uiMode.simple' : 'uiMode.advanced')

  const quickSteps = [
    {
      title: t('guide.quickStart.steps.one.title'),
      body: t('guide.quickStart.steps.one.body'),
    },
    {
      title: t('guide.quickStart.steps.two.title'),
      body: t('guide.quickStart.steps.two.body'),
    },
    {
      title: t('guide.quickStart.steps.three.title'),
      body: t('guide.quickStart.steps.three.body'),
    },
  ]
  const modeItems = TRANSFER_MODES.map((mode) => ({
    title: t(`transfer.modes.${mode}`),
    body: t(`transfer.modeHints.${mode}`),
  }))
  const conflictItems = CONFLICT_POLICIES.map((conflict) => ({
    title: t(`transfer.conflicts.${conflict}`),
    body: t(`transfer.conflictHints.${conflict}`),
  }))
  const verifyItems = VERIFY_OPTIONS.map((option) => ({
    title: t(`transfer.options.${option}`),
    body: t(`transfer.optionHints.${option}`),
  }))
  const remoteItems = [
    {
      title: t('guide.sections.remote.items.address.title'),
      body: t('guide.sections.remote.items.address.body'),
    },
    {
      title: t('guide.sections.remote.items.ssh.title'),
      body: t('guide.sections.remote.items.ssh.body'),
    },
    {
      title: t('guide.sections.remote.items.limits.title'),
      body: t('guide.sections.remote.items.limits.body'),
    },
    {
      title: t('guide.sections.remote.items.excludes.title'),
      body: t('guide.sections.remote.items.excludes.body'),
    },
  ]
  const automateItems = [
    {
      title: t('guide.sections.automate.items.presets.title'),
      body: t('guide.sections.automate.items.presets.body'),
    },
    {
      title: t('guide.sections.automate.items.schedules.title'),
      body: t('guide.sections.automate.items.schedules.body'),
    },
    {
      title: t('guide.sections.automate.items.history.title'),
      body: t('guide.sections.automate.items.history.body'),
    },
    {
      title: t('guide.sections.automate.items.export.title'),
      body: t('guide.sections.automate.items.export.body'),
    },
  ]
  const troubleshootItems = [
    {
      title: t('guide.sections.troubleshoot.items.engine.title'),
      body: t('guide.sections.troubleshoot.items.engine.body'),
    },
    {
      title: t('guide.sections.troubleshoot.items.permissions.title'),
      body: t('guide.sections.troubleshoot.items.permissions.body'),
    },
    {
      title: t('guide.sections.troubleshoot.items.sync.title'),
      body: t('guide.sections.troubleshoot.items.sync.body'),
    },
    {
      title: t('guide.sections.troubleshoot.items.logs.title'),
      body: t('guide.sections.troubleshoot.items.logs.body'),
    },
  ]
  const updateItems = [
    {
      title: t('guide.sections.updates.items.auto.title'),
      body: t('guide.sections.updates.items.auto.body'),
    },
    {
      title: t('guide.sections.updates.items.signatures.title'),
      body: t('guide.sections.updates.items.signatures.body'),
    },
    {
      title: t('guide.sections.updates.items.privacy.title'),
      body: t('guide.sections.updates.items.privacy.body'),
    },
  ]

  return (
    <div className="page-enter mx-auto max-w-6xl">
      <PageHeader
        eyebrow={t('guide.eyebrow')}
        title={t('guide.title')}
        subtitle={t('guide.subtitle')}
        actions={
          <Button
            variant="primary"
            icon={<Play className="size-4" />}
            onClick={() => setView('transfer')}
          >
            {t('transfer.start')}
          </Button>
        }
      />

      <section className="panel p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface-2 text-ink-2">
            <Rocket className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-ink">
              {t('guide.quickStart.title')}
            </h2>
            <p className="mt-1 text-xs leading-5 text-ink-3">{t('guide.quickStart.intro')}</p>
          </div>
        </div>

        <ol className="mt-5 grid gap-3 md:grid-cols-3">
          {quickSteps.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-line bg-surface-2/50 p-4">
              <span className="flex size-6 items-center justify-center rounded-full bg-brand/10 text-xs font-semibold text-brand">
                {index + 1}
              </span>
              <p className="mt-3 text-sm font-medium text-ink">{step.title}</p>
              <p className="mt-1 text-xs leading-5 text-ink-3">{step.body}</p>
            </li>
          ))}
        </ol>

        <p className="mt-4 text-xs leading-5 text-ink-3">{t('guide.shortcuts')}</p>
      </section>

      <section className="mt-4 flex flex-col gap-4 rounded-2xl border border-brand/25 bg-brand-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-brand/20 bg-surface/70 text-brand">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight text-ink">
              {t('guide.mode.title')}
            </h2>
            <p className="mt-1 text-xs leading-5 text-ink-2">{t('guide.mode.body')}</p>
          </div>
        </div>
        <Button
          variant="secondary"
          icon={<SlidersHorizontal className="size-4" />}
          onClick={() => void setUiMode(nextMode)}
        >
          {t('guide.switchMode', { mode: nextModeName })}
        </Button>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <GuideSection
          icon={<ArrowLeftRight className="size-4" aria-hidden="true" />}
          title={t('guide.sections.modes.title')}
          intro={t('guide.sections.modes.intro')}
        >
          <GuideItems items={modeItems} />
        </GuideSection>

        <GuideSection
          icon={<Files className="size-4" aria-hidden="true" />}
          title={t('guide.sections.conflicts.title')}
          intro={t('guide.sections.conflicts.intro')}
        >
          <GuideItems items={conflictItems} />
        </GuideSection>

        <GuideSection
          icon={<ShieldCheck className="size-4" aria-hidden="true" />}
          title={t('guide.sections.verify.title')}
          intro={t('guide.sections.verify.intro')}
        >
          <GuideItems items={verifyItems} />
          <p className="mt-3 text-xs leading-5 text-ink-3">{t('transfer.verifyUnavailable')}</p>
        </GuideSection>

        <GuideSection
          icon={<Network className="size-4" aria-hidden="true" />}
          title={t('guide.sections.remote.title')}
          intro={t('guide.sections.remote.intro')}
        >
          <GuideItems items={remoteItems} />
        </GuideSection>

        <GuideSection
          icon={<CalendarClock className="size-4" aria-hidden="true" />}
          title={t('guide.sections.automate.title')}
          intro={t('guide.sections.automate.intro')}
        >
          <GuideItems items={automateItems} />
        </GuideSection>

        <GuideSection
          icon={<LifeBuoy className="size-4" aria-hidden="true" />}
          title={t('guide.sections.troubleshoot.title')}
          intro={t('guide.sections.troubleshoot.intro')}
        >
          <GuideItems items={troubleshootItems} />
        </GuideSection>

        <GuideSection
          icon={<RefreshCw className="size-4" aria-hidden="true" />}
          title={t('guide.sections.updates.title')}
          intro={t('guide.sections.updates.intro')}
        >
          <GuideItems items={updateItems} />
        </GuideSection>
      </div>
    </div>
  )
}
