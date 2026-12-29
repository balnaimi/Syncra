import { cn } from '../lib/cn'

interface SectionHeadingProps {
  eyebrow: string
  title: string
  body?: string
  align?: 'start' | 'center'
  className?: string
}

export function SectionHeading({
  eyebrow,
  title,
  body,
  align = 'start',
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
        {title}
      </h2>
      {body && <p className="mt-4 text-base leading-7 text-ink-2">{body}</p>}
    </div>
  )
}
