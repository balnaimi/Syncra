import { cn } from '@renderer/lib/cn'

interface ProgressBarProps {
  percent: number | null
  indeterminate?: boolean
  tone?: 'brand' | 'success' | 'danger'
  className?: string
}

export function ProgressBar({
  percent,
  indeterminate = false,
  tone = 'brand',
  className,
}: ProgressBarProps) {
  const value = percent === null ? 0 : Math.min(100, Math.max(0, percent))
  const fill =
    tone === 'success'
      ? 'bg-success'
      : tone === 'danger'
        ? 'bg-danger'
        : 'bg-[linear-gradient(90deg,var(--brand),var(--accent))]'

  return (
    <div
      className={cn('progress-track', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : value}
    >
      {indeterminate ? (
        <div className="progress-indeterminate h-full w-full" />
      ) : (
        <div
          className={cn('h-full rounded-full transition-[width] duration-300 ease-out', fill)}
          style={{ width: `${value}%` }}
        />
      )}
    </div>
  )
}
