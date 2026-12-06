import { useState, type ReactNode } from 'react'
import { CalendarIcon } from 'lucide-react'
import { dataParaDia, diaParaData, formatarDia, type Dia } from '@/shared/lib/datas'
import { cn } from '@/shared/lib/cn'
import { Button } from '../ui/button'
import { Calendar } from '../ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'

/** Escolher um dia: Calendar dentro de Popover. */
export function SeletorData({
  valor,
  aoMudar,
  children,
  placeholder = 'Sem data',
  className,
  limpar,
  align = 'start',
}: {
  valor: Dia | null
  aoMudar: (dia: Dia | null) => void
  children?: ReactNode
  placeholder?: string
  className?: string
  limpar?: boolean
  align?: 'start' | 'center' | 'end'
}) {
  const [aberto, setAberto] = useState(false)
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        {children ?? (
          <Button
            variant="outline"
            className={cn('justify-start gap-2 text-left', !valor && 'text-texto-4', className)}
          >
            <CalendarIcon className="text-texto-3" />
            {valor ? formatarDia(valor, "EEE, d 'de' MMM") : placeholder}
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align={align}>
        <Calendar
          mode="single"
          selected={valor ? diaParaData(valor) : undefined}
          defaultMonth={valor ? diaParaData(valor) : undefined}
          onSelect={(d) => {
            if (d) aoMudar(dataParaDia(d))
            setAberto(false)
          }}
        />
        {limpar && valor && (
          <Button
            variant="ghost"
            size="sm"
            className="mt-1 w-full"
            onClick={() => {
              aoMudar(null)
              setAberto(false)
            }}
          >
            Tirar a data
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
