import { cn } from '@/shared/lib/cn'
import type { CorOpcao } from '@/shared/lib/cores'

const FUNDO: Record<CorOpcao, string> = {
  azul: 'bg-opcao-azul/15 text-opcao-azul',
  verde: 'bg-opcao-verde/15 text-opcao-verde',
  amarelo: 'bg-opcao-amarelo/18 text-opcao-amarelo',
  roxo: 'bg-opcao-roxo/15 text-opcao-roxo',
  rosa: 'bg-opcao-rosa/15 text-opcao-rosa',
  laranja: 'bg-opcao-laranja/15 text-opcao-laranja',
  menta: 'bg-opcao-menta/15 text-opcao-menta',
  cinza: 'bg-opcao-cinza/15 text-opcao-cinza',
}

const PONTO: Record<CorOpcao, string> = {
  azul: 'bg-opcao-azul',
  verde: 'bg-opcao-verde',
  amarelo: 'bg-opcao-amarelo',
  roxo: 'bg-opcao-roxo',
  rosa: 'bg-opcao-rosa',
  laranja: 'bg-opcao-laranja',
  menta: 'bg-opcao-menta',
  cinza: 'bg-opcao-cinza',
}

/** Opção colorida de uma seleção. */
export function Chip({
  cor,
  children,
  className,
}: {
  cor: CorOpcao
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] max-w-full items-center truncate rounded-sm px-1.5 text-[13px] leading-none',
        FUNDO[cor],
        className,
      )}
    >
      <span className="truncate">{children}</span>
    </span>
  )
}

export function PontoDeCor({ cor, className }: { cor: CorOpcao; className?: string }) {
  return <span className={cn('inline-block size-2 shrink-0 rounded-full', PONTO[cor], className)} />
}
