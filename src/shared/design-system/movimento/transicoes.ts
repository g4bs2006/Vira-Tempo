import type { Transition } from 'motion/react'

/**
 * Durações da decisão 0006 (revistas na 0016): micro 150 ms, transição 250 ms,
 * saída bem curta. Movimento pequeno e rápido: o app deve parecer leve.
 */
export const DURACAO = {
  micro: 0.15,
  transicao: 0.25,
  saida: 0.1,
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
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0, transition: SUAVE },
  exit: { opacity: 0, transition: { duration: DURACAO.saida } },
} as const

/** Lista com filhos entrando em cascata curta. */
export const CASCATA = {
  animate: { transition: { staggerChildren: 0.02 } },
} as const

export const FILHO_DA_CASCATA = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0, transition: SUAVE },
} as const

/**
 * Esqueleto que só aparece se o carregamento demorar: dados locais chegam em
 * poucos ms, e um esqueleto piscando deixa a troca de tela pesada.
 */
export const ESQUELETO = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { delay: 0.15, duration: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.06 } },
} as const

/** Conteúdo que substitui o esqueleto: só aparece, sem deslocar. */
export const CONTEUDO = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.18 } },
} as const
