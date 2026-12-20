import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { FILHO_DA_CASCATA } from '@/shared/design-system'
import type { CorOpcao } from '@/shared/lib/cores'
import { cn } from '@/shared/lib/cn'
import { formatarDia, primeiraMaiuscula } from '@/shared/lib/datas'
import type { Mes } from '../domain/financas'

/** Fundo na cor de uma opção (categoria). Classes inteiras para o Tailwind achar. */
export const FUNDO_OPCAO: Record<CorOpcao, string> = {
  azul: 'bg-opcao-azul',
  verde: 'bg-opcao-verde',
  amarelo: 'bg-opcao-amarelo',
  roxo: 'bg-opcao-roxo',
  rosa: 'bg-opcao-rosa',
  laranja: 'bg-opcao-laranja',
  menta: 'bg-opcao-menta',
  cinza: 'bg-opcao-cinza',
}

export function fundoDaCategoria(cor: CorOpcao | null | undefined) {
  return cor ? FUNDO_OPCAO[cor] : 'bg-texto-4'
}

/** "Janeiro de 2027". */
export function nomeDoMes(mes: Mes): string {
  return primeiraMaiuscula(formatarDia(`${mes}-01`, "MMMM 'de' yyyy"))
}

/** "jan" (ou "jan 27" quando pede o ano). */
export function nomeCurtoDoMes(mes: Mes, comAno = false): string {
  return formatarDia(`${mes}-01`, comAno ? 'MMM yy' : 'MMM').replace('.', '')
}

/** Cartão de uma seção, com título e uma ação opcional à direita. */
export function Bloco({
  titulo,
  subtitulo,
  acao,
  children,
  className,
}: {
  titulo: string
  subtitulo?: ReactNode
  acao?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <motion.section
      variants={FILHO_DA_CASCATA}
      aria-label={titulo}
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-xl border border-linha bg-cartao p-4',
        className,
      )}
    >
      <header className="flex min-h-8 items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-[15px]">{titulo}</h2>
          {subtitulo && <p className="text-[13px] text-texto-3">{subtitulo}</p>}
        </div>
        {acao}
      </header>
      {children}
    </motion.section>
  )
}

/** Barra fina com uma parte cheia e outra clara (feito × planejado). */
export function BarraDupla({
  cheia,
  clara,
  total,
  classe,
  rotulo,
}: {
  cheia: number
  clara: number
  total: number
  /** Classe de fundo das duas partes. */
  classe: string
  rotulo: string
}) {
  const a = total > 0 ? Math.min(1, cheia / total) : 0
  const b = total > 0 ? Math.min(1 - a, clara / total) : 0
  return (
    <div
      className="flex h-2 overflow-hidden rounded-full bg-painel"
      role="img"
      aria-label={rotulo}
    >
      <motion.div
        className={cn('h-full', classe)}
        initial={{ width: 0 }}
        animate={{ width: `${a * 100}%` }}
        transition={{ type: 'spring', stiffness: 140, damping: 22 }}
      />
      <motion.div
        className={cn('h-full opacity-35', classe)}
        initial={{ width: 0 }}
        animate={{ width: `${b * 100}%` }}
        transition={{ type: 'spring', stiffness: 140, damping: 22, delay: 0.05 }}
      />
    </div>
  )
}

/** Quadradinho da legenda: cheio (feito) ou claro (planejado). */
export function ChaveFeitoPlanejado({ classe }: { classe: string }) {
  return (
    <span className="flex items-center gap-3 text-[12px] text-texto-3">
      <span className="flex items-center gap-1.5">
        <span aria-hidden className={cn('size-2.5 rounded-[3px]', classe)} />
        Feito
      </span>
      <span className="flex items-center gap-1.5">
        <span aria-hidden className={cn('size-2.5 rounded-[3px] opacity-35', classe)} />
        Planejado
      </span>
    </span>
  )
}
