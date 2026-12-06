import { useMemo, useState, type ReactNode } from 'react'
import { ClockIcon } from 'lucide-react'
import { formatarHorario, HORARIOS_SUGERIDOS, lerHorario } from '@/shared/lib/horario'
import { cn } from '@/shared/lib/cn'
import { Button } from '../ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'

/** Horário: lista pesquisável que aceita "1430" ou "14h30". */
export function SeletorHorario({
  valor,
  aoMudar,
  children,
  placeholder = '--:--',
  className,
}: {
  valor: number | null
  aoMudar: (minutos: number | null) => void
  children?: ReactNode
  placeholder?: string
  className?: string
}) {
  const [aberto, setAberto] = useState(false)
  const [busca, setBusca] = useState('')
  const digitado = lerHorario(busca)
  const lista = useMemo(() => {
    if (!busca) return HORARIOS_SUGERIDOS
    const t = busca.replace(/\D/g, '')
    return HORARIOS_SUGERIDOS.filter((m) => formatarHorario(m).replace(':', '').startsWith(t))
  }, [busca])

  function escolher(m: number | null) {
    aoMudar(m)
    setAberto(false)
    setBusca('')
  }

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        {children ?? (
          <Button
            variant="outline"
            className={cn(
              'justify-start gap-2 numeros',
              valor == null && 'text-texto-4',
              className,
            )}
          >
            <ClockIcon className="text-texto-3" />
            {valor == null ? placeholder : formatarHorario(valor)}
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-52 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="14h30"
            value={busca}
            onValueChange={setBusca}
            inputMode="numeric"
          />
          <CommandList>
            <CommandEmpty>Horário inválido</CommandEmpty>
            <CommandGroup>
              {digitado != null && !lista.includes(digitado) && (
                <CommandItem
                  value={`d-${digitado}`}
                  onSelect={() => escolher(digitado)}
                  className="numeros"
                >
                  {formatarHorario(digitado)}
                </CommandItem>
              )}
              {lista.map((m) => (
                <CommandItem
                  key={m}
                  value={String(m)}
                  onSelect={() => escolher(m)}
                  className={cn('numeros', m === valor && 'bg-selecao')}
                >
                  {formatarHorario(m)}
                </CommandItem>
              ))}
              {valor != null && !busca && (
                <CommandItem
                  value="limpar"
                  onSelect={() => escolher(null)}
                  className="text-texto-3"
                >
                  Sem horário
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
