import { cn } from '@renderer/lib/cn'
import { LoaderCircle } from 'lucide-react'
import { type ButtonHTMLAttributes, forwardRef, type ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft'
export type ButtonSize = 'sm' | 'md' | 'lg'

const BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-[background-color,color,border-color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.985]'

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-brand-foreground shadow-[0_14px_30px_-16px_var(--brand)] hover:bg-brand-strong',
  secondary: 'border border-line bg-surface-2 text-ink hover:bg-surface-3',
  ghost: 'text-ink-2 hover:bg-surface-2 hover:text-ink',
  danger: 'border border-danger/25 bg-danger/10 text-danger hover:bg-danger/15',
  soft: 'bg-brand-soft text-brand hover:bg-brand/15',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-sm',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'md',
    loading = false,
    icon,
    className,
    children,
    disabled,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(BASE, VARIANTS[variant], SIZES[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  )
})

const ICON_SIZES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'size-8',
  md: 'size-9',
  lg: 'size-10',
}

const ICON_VARIANTS: Record<'ghost' | 'secondary' | 'soft' | 'danger', string> = {
  ghost: 'text-ink-2 hover:bg-surface-2 hover:text-ink',
  secondary: 'border border-line bg-surface-2 text-ink-2 hover:bg-surface-3 hover:text-ink',
  soft: 'bg-brand-soft text-brand hover:bg-brand/15',
  danger: 'border border-danger/25 bg-danger/10 text-danger hover:bg-danger/15',
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  variant?: 'ghost' | 'secondary' | 'soft' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = 'ghost', size = 'md', className, children, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-xl transition-[background-color,color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:pointer-events-none disabled:opacity-40 active:scale-95',
        ICON_SIZES[size],
        ICON_VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
})
