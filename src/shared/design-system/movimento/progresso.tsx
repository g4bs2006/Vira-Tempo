import { motion } from 'motion/react'
import { useTransicao } from './use-transicao'
import { cn } from '@/shared/lib/cn'

const ESTADO = {
  neutro: 'text-texto',
  ok: 'text-ok',
  atencao: 'text-atencao',
  risco: 'text-risco',
  /** Na cor do grupo de quem está em volta (classe cor-*). */
  grupo: 'text-grupo-marca',
} as const

export type TomProgresso = keyof typeof ESTADO

/** Anel de progresso (0 a 1) que avança com mola. */
export function AnelProgresso({
  valor,
  tamanho = 40,
  espessura = 3.5,
  tom = 'neutro',
  className,
  children,
}: {
  valor: number
  tamanho?: number
  espessura?: number
  tom?: TomProgresso
  className?: string
  children?: React.ReactNode
}) {
  const transicao = useTransicao({ type: 'spring', stiffness: 120, damping: 22 })
  const r = (tamanho - espessura) / 2
  const v = Math.max(0, Math.min(1, valor))
  return (
    <div
      className={cn('relative grid shrink-0 place-items-center', className)}
      style={{ width: tamanho, height: tamanho }}
    >
      <svg width={tamanho} height={tamanho} className="-rotate-90" aria-hidden>
        <circle
          cx={tamanho / 2}
          cy={tamanho / 2}
          r={r}
          fill="none"
          strokeWidth={espessura}
          className={tom === 'grupo' ? 'stroke-grupo-fundo' : 'stroke-linha-2'}
        />
        <motion.circle
          cx={tamanho / 2}
          cy={tamanho / 2}
          r={r}
          fill="none"
          strokeWidth={espessura}
          strokeLinecap="round"
          stroke="currentColor"
          className={ESTADO[tom]}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: v, opacity: v === 0 ? 0 : 1 }}
          transition={transicao}
        />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center">{children}</div>}
    </div>
  )
}

/** Barra de progresso (0 a 1). */
export function BarraProgresso({
  valor,
  tom = 'neutro',
  className,
}: {
  valor: number
  tom?: TomProgresso
  className?: string
}) {
  const v = Math.max(0, Math.min(1, valor))
  const transicao = useTransicao({ type: 'spring', stiffness: 120, damping: 22 })
  return (
    <div className={cn('h-1 w-full overflow-hidden rounded-full bg-linha-2', className)}>
      <motion.div
        className={cn('h-full rounded-full bg-current', ESTADO[tom])}
        initial={{ width: 0 }}
        animate={{ width: `${v * 100}%` }}
        transition={transicao}
      />
    </div>
  )
}
