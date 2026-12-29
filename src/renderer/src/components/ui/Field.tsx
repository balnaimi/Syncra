import { cn } from '@renderer/lib/cn'
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'

interface FieldShellProps {
  label: string
  hint?: string
  id?: string
  children: ReactNode
  className?: string
}

export function FieldShell({ label, hint, id, children, className }: FieldShellProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-xs font-semibold text-ink-2">
        {label}
      </label>
      {children}
      {hint && <p className="mt-2 text-xs leading-5 text-ink-3">{hint}</p>}
    </div>
  )
}

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('input h-11', className)} {...props} />
}

export function TextArea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('input min-h-24 resize-y', className)} {...props} />
}
