import * as React from 'react'
import { cn } from '@/shared/lib/cn'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex h-10 w-full min-w-0 rounded-md border border-input bg-cartao px-3 py-1 text-base text-texto transition-[color,box-shadow] outline-none placeholder:text-texto-4 disabled:pointer-events-none disabled:opacity-50 md:text-sm',
        'focus-visible:border-linha-2 focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'aria-invalid:border-risco aria-invalid:ring-risco/20',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
