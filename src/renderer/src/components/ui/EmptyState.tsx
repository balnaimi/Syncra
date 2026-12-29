import { cn } from '@renderer/lib/cn'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-surface/50 px-6 py-14 text-center',
        className,
      )}
    >
      <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-brand/15 bg-brand-soft text-brand">
        {icon}
      </div>
      <h2 className="text-base font-semibold tracking-tight text-ink">{title}</h2>
      {description && <p className="mt-2 max-w-md text-sm leading-6 text-ink-2">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
