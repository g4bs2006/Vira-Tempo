import * as React from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/cn'

function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'peer relative inline-flex h-[22px] w-[38px] shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-linha-2 transition-colors duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-acao',
        "before:absolute before:-inset-[9px] before:content-['']",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-[18px] rounded-full bg-cartao shadow-[0_1px_2px_rgb(0_0_0/0.25)] ring-0 transition-transform duration-200 data-[state=checked]:translate-x-[17px] data-[state=unchecked]:translate-x-px motion-reduce:transition-none"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
