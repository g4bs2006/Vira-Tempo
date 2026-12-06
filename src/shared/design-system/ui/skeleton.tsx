import { cn } from '@/shared/lib/cn'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn('animate-pulse rounded-md bg-selecao motion-reduce:animate-none', className)}
      {...props}
    />
  )
}

export { Skeleton }
