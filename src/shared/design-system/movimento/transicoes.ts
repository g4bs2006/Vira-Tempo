import type { Transition } from 'motion/react'

/** Durações da decisão 0006: micro 150–250 ms, transição 250–400 ms, saída mais rápida. */
export const DURACAO = {
  micro: 0.18,
  transicao: 0.32,
  saida: 0.16,
} as const

export const SUAVE: Transition = {
  type: 'tween',
  ease: [0.22, 1, 0.36, 1],
  duration: DURACAO.transicao,
}
export const RAPIDO: Transition = {
  type: 'tween',
  ease: [0.22, 1, 0.36, 1],
  duration: DURACAO.micro,
}
export const MOLA: Transition = { type: 'spring', stiffness: 520, damping: 40, mass: 0.8 }
export const MOLA_LEVE: Transition = { type: 'spring', stiffness: 360, damping: 34 }

/** Item de lista entrando e saindo. Use com `layout` e `AnimatePresence`. */
export const ITEM_DE_LISTA = {
  initial: { opacity: 0, y: 6, scale: 0.99 },
  animate: { opacity: 1, y: 0, scale: 1, transition: SUAVE },
  exit: { opacity: 0, scale: 0.98, transition: { duration: DURACAO.saida } },
} as const

/** Lista com filhos entrando em cascata curta. */
export const CASCATA = {
  animate: { transition: { staggerChildren: 0.035 } },
} as const

export const FILHO_DA_CASCATA = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: SUAVE },
} as const
