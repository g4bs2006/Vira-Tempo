import { motion } from 'motion/react'
import { cn } from '@/shared/lib/cn'

/** Avaliação em escala (1–5 ou 1–10), com pontos que se acendem. */
export function Avaliacao({
  escala,
  valor,
  aoMudar,
  tamanho = 'normal',
  'aria-label': ariaLabel,
}: {
  escala: number
  valor: number | null
  aoMudar?: (v: number | null) => void
  tamanho?: 'normal' | 'pequeno'
  'aria-label'?: string
}) {
  const pequeno = tamanho === 'pequeno'
  return (
    <div
      role={aoMudar ? 'radiogroup' : 'img'}
      aria-label={ariaLabel ?? `${valor ?? 0} de ${escala}`}
      className="flex items-center"
    >
      {Array.from({ length: escala }, (_, i) => {
        const n = i + 1
        const aceso = valor != null && n <= valor
        const ponto = (
          <motion.span
            className={cn(
              'block rounded-full',
              pequeno ? 'size-1.5' : 'size-2.5',
              aceso ? 'bg-texto-2' : 'bg-linha-2',
            )}
            initial={false}
            animate={{ scale: aceso ? 1 : 0.85 }}
            transition={{
              type: 'spring',
              stiffness: 600,
              damping: 30,
              delay: aceso ? i * 0.02 : 0,
            }}
          />
        )
        if (!aoMudar) {
          return (
            <span key={n} className={pequeno ? 'px-[1.5px]' : 'px-[3px]'}>
              {ponto}
            </span>
          )
        }
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={valor === n}
            aria-label={`${n}`}
            onClick={() => aoMudar(valor === n ? null : n)}
            className="grid h-10 w-7 cursor-pointer place-items-center rounded-md transition-colors hover:bg-hover"
          >
            {ponto}
          </button>
        )
      })}
    </div>
  )
}
