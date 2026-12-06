import * as React from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { DayPicker, getDefaultClassNames } from 'react-day-picker'
import { ptBR } from 'react-day-picker/locale'
import { cn } from '@/shared/lib/cn'
import { buttonVariants } from './button'

/** Calendar do shadcn (react-day-picker), em português, semana no domingo. */
function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  const padrao = getDefaultClassNames()
  return (
    <DayPicker
      locale={ptBR}
      weekStartsOn={0}
      showOutsideDays={showOutsideDays}
      className={cn('p-1 [--cell-size:2.5rem] md:[--cell-size:2.25rem]', className)}
      classNames={{
        root: cn('w-fit', padrao.root),
        months: cn('relative flex flex-col gap-4', padrao.months),
        month: cn('flex w-full flex-col gap-3', padrao.month),
        nav: cn('absolute inset-x-0 top-0 flex w-full items-center justify-between', padrao.nav),
        button_previous: cn(
          buttonVariants({ variant: 'ghost' }),
          'size-(--cell-size) p-0',
          padrao.button_previous,
        ),
        button_next: cn(
          buttonVariants({ variant: 'ghost' }),
          'size-(--cell-size) p-0',
          padrao.button_next,
        ),
        month_caption: cn(
          'flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)',
          padrao.month_caption,
        ),
        caption_label: cn('text-sm font-medium capitalize', padrao.caption_label),
        weekdays: cn('flex', padrao.weekdays),
        weekday: cn(
          'flex-1 text-[12px] font-normal text-texto-4 capitalize select-none',
          padrao.weekday,
        ),
        week: cn('mt-1 flex w-full', padrao.week),
        day: cn('relative aspect-square h-full w-full p-0 text-center select-none', padrao.day),
        today: cn('[&>button]:ring-1 [&>button]:ring-linha-2', padrao.today),
        outside: cn('text-texto-4', padrao.outside),
        disabled: cn('text-texto-4 opacity-50', padrao.disabled),
        hidden: cn('invisible', padrao.hidden),
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: c, ...p }) =>
          orientation === 'left' ? (
            <ChevronLeftIcon className={cn('size-4', c)} {...p} />
          ) : (
            <ChevronRightIcon className={cn('size-4', c)} {...p} />
          ),
        DayButton: ({ day, modifiers, className: c, ...p }) => {
          const ref = React.useRef<HTMLButtonElement>(null)
          React.useEffect(() => {
            if (modifiers.focused) ref.current?.focus()
          }, [modifiers.focused])
          return (
            <button
              ref={ref}
              data-day={day.date.toLocaleDateString('pt-BR')}
              data-selected={modifiers.selected || undefined}
              className={cn(
                'flex aspect-square size-auto w-full min-w-(--cell-size) cursor-pointer items-center justify-center rounded-md numeros text-sm transition-colors duration-150 hover:bg-hover data-[selected]:bg-acao data-[selected]:text-acao-texto',
                c,
              )}
              {...p}
            />
          )
        },
      }}
      {...props}
    />
  )
}

export { Calendar }
