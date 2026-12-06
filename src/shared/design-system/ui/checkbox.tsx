import * as React from 'react'
import { Checkbox as CheckboxPrimitive } from 'radix-ui'
import { motion } from 'motion/react'
import { cn } from '@/shared/lib/cn'

/** Checkbox do shadcn com a marcação desenhada pelo Motion. */
function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer relative grid size-[18px] shrink-0 cursor-pointer place-items-center rounded-[5px] border border-linha-2 bg-cartao transition-colors duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-acao data-[state=checked]:bg-acao data-[state=checked]:text-acao-texto',
        // alvo de toque maior que o desenho
        "before:absolute before:-inset-[11px] before:content-['']",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator forceMount className="grid place-items-center">
        <svg viewBox="0 0 12 12" className="size-3" fill="none" aria-hidden>
          <motion.path
            d="M2.5 6.3 5 8.6 9.6 3.6"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{
              pathLength: props.checked === true ? 1 : 0,
              opacity: props.checked === true ? 1 : 0,
            }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          />
        </svg>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
