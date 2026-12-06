import { useState, type ReactNode } from 'react'
import { CheckIcon, ChevronDownIcon, PlusIcon } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import type { CorOpcao } from '@/shared/lib/cores'
import { cn } from '@/shared/lib/cn'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { Chip, PontoDeCor } from './chip'
import { RAPIDO } from '../movimento/transicoes'

export interface OpcaoVisual {
  id: string
  nome: string
  cor: CorOpcao
}

/** Seleção ou multisseleção com chips coloridos (Command + Popover). */
export function SeletorOpcoes({
  opcoes,
  selecionadas,
  multiplo = false,
  aoMudar,
  placeholder = 'Escolher',
  children,
  className,
  'aria-label': ariaLabel,
  aoCriar,
}: {
  /** Quando existe, a busca oferece "Criar …" e a opção nova já fica escolhida. */
  aoCriar?: (nome: string) => Promise<OpcaoVisual | null>
  opcoes: OpcaoVisual[]
  selecionadas: string[]
  multiplo?: boolean
  aoMudar: (ids: string[]) => void
  placeholder?: string
  children?: ReactNode
  className?: string
  'aria-label'?: string
}) {
  const [aberto, setAberto] = useState(false)
  const [busca, setBusca] = useState('')
  // opções criadas aqui aparecem antes de os dados voltarem do repositório
  const [criadas, setCriadas] = useState<OpcaoVisual[]>([])
  const todas = [...opcoes, ...criadas.filter((c) => !opcoes.some((o) => o.id === c.id))]
  const escolhidas = todas.filter((o) => selecionadas.includes(o.id))
  const termo = busca.trim()
  const podeCriar =
    !!aoCriar &&
    termo !== '' &&
    !todas.some((o) => o.nome.toLocaleLowerCase('pt-BR') === termo.toLocaleLowerCase('pt-BR'))

  async function criar() {
    if (!aoCriar) return
    const nova = await aoCriar(termo)
    if (!nova) return
    setCriadas((l) => [...l, nova])
    setBusca('')
    if (multiplo) aoMudar([...selecionadas, nova.id])
    else {
      aoMudar([nova.id])
      setAberto(false)
    }
  }

  function alternar(id: string) {
    if (!multiplo) {
      aoMudar(selecionadas[0] === id ? [] : [id])
      setAberto(false)
      return
    }
    aoMudar(
      selecionadas.includes(id) ? selecionadas.filter((s) => s !== id) : [...selecionadas, id],
    )
  }

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        {children ?? (
          <button
            type="button"
            aria-label={ariaLabel}
            className={cn(
              'flex min-h-10 w-full cursor-pointer items-center gap-1 rounded-md border border-input bg-cartao px-2 py-1 text-left text-sm transition-colors hover:bg-hover',
              className,
            )}
          >
            <span className="flex min-w-0 flex-1 flex-wrap gap-1">
              <AnimatePresence initial={false} mode="popLayout">
                {escolhidas.map((o) => (
                  <motion.span
                    key={o.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={RAPIDO}
                  >
                    <Chip cor={o.cor}>{o.nome}</Chip>
                  </motion.span>
                ))}
              </AnimatePresence>
              {escolhidas.length === 0 && <span className="px-1 text-texto-4">{placeholder}</span>}
            </span>
            <ChevronDownIcon className="size-4 shrink-0 text-texto-4" />
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-60 p-0" align="start">
        <Command>
          {(todas.length > 6 || aoCriar) && (
            <CommandInput
              placeholder={aoCriar ? 'Buscar ou criar' : 'Buscar'}
              value={busca}
              onValueChange={setBusca}
            />
          )}
          <CommandList>
            {!podeCriar && <CommandEmpty>Nada encontrado</CommandEmpty>}
            <CommandGroup>
              {todas.map((o) => {
                const marcada = selecionadas.includes(o.id)
                return (
                  <CommandItem key={o.id} value={o.nome} onSelect={() => alternar(o.id)}>
                    <PontoDeCor cor={o.cor} />
                    <span className="flex-1 truncate">{o.nome}</span>
                    <CheckIcon
                      className={cn(
                        'size-4 transition-opacity',
                        marcada ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                  </CommandItem>
                )
              })}
              {podeCriar && (
                <CommandItem value={`__criar__${termo}`} onSelect={() => void criar()}>
                  <PlusIcon />
                  <span className="truncate">
                    Criar <span className="text-texto">“{termo}”</span>
                  </span>
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
