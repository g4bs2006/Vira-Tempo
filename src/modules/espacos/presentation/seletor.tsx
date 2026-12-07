import { useState } from 'react'
import {
  CheckIcon,
  ChevronsUpDownIcon,
  KeyRoundIcon,
  PlusIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { Button, Popover, PopoverContent, PopoverTrigger } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { useEspacos } from './contexto'
import { FolhaNovoEspaco, FolhaTenhoCodigo } from './novo-espaco'

/** Trocar de espaço (barra lateral e Mais). */
export function SeletorDeEspaco({
  compacto,
  className,
}: {
  compacto?: boolean
  className?: string
}) {
  const { lista, atual, trocar } = useEspacos()
  const [aberto, setAberto] = useState(false)
  const [novo, setNovo] = useState(false)
  const [codigo, setCodigo] = useState(false)
  const Icone = atual.pessoal ? UserIcon : UsersIcon
  return (
    <>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Espaço: ${atual.nome}. Trocar de espaço`}
            className={cn(
              'flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-lg border border-linha bg-cartao px-2.5 text-left text-sm transition-colors hover:border-linha-2',
              compacto && 'justify-center px-0',
              className,
            )}
          >
            <Icone
              className={cn('size-4 shrink-0', atual.pessoal ? 'text-texto-3' : 'text-acao')}
            />
            {!compacto && (
              <>
                <span className="min-w-0 flex-1 truncate">{atual.nome}</span>
                <ChevronsUpDownIcon className="size-3.5 shrink-0 text-texto-4" />
              </>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 p-1">
          <ul aria-label="Seus espaços" className="flex flex-col">
            {lista.map((e) => {
              const I = e.pessoal ? UserIcon : UsersIcon
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setAberto(false)
                      if (e.id !== atual.id) trocar(e.id)
                    }}
                    className="flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-hover"
                  >
                    <I className="size-4 shrink-0 text-texto-3" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate">{e.nome}</span>
                      <span className="text-[12px] text-texto-4">
                        {e.pessoal
                          ? 'Só você'
                          : `${e.membros} ${e.membros === 1 ? 'pessoa' : 'pessoas'}`}
                      </span>
                    </span>
                    {e.id === atual.id && <CheckIcon className="size-4 text-acao" />}
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="mt-1 flex flex-col border-t border-linha pt-1">
            {!atual.pessoal && (
              <Button variant="ghost" size="sm" className="h-10 justify-start gap-2" asChild>
                <Link to="/mais/espaco" onClick={() => setAberto(false)}>
                  <SettingsIcon />
                  Pessoas e ajustes do espaço
                </Link>
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-10 justify-start gap-2"
              onClick={() => {
                setAberto(false)
                setNovo(true)
              }}
            >
              <PlusIcon />
              Espaço compartilhado
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-10 justify-start gap-2"
              onClick={() => {
                setAberto(false)
                setCodigo(true)
              }}
            >
              <KeyRoundIcon />
              Tenho um código
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      <FolhaNovoEspaco aberta={novo} aoMudarAberta={setNovo} />
      <FolhaTenhoCodigo aberta={codigo} aoMudarAberta={setCodigo} />
    </>
  )
}
