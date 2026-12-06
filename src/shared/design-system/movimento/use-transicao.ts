import { useReducedMotion, type Transition } from 'motion/react'

const SEM_MOVIMENTO: Transition = { duration: 0 }

/**
 * Com `prefers-reduced-motion`, animações de tamanho (largura, altura, anéis)
 * ficam instantâneas. Transformações já são desligadas pelo MotionConfig; a
 * opacidade continua.
 */
export function useTransicao(t: Transition): Transition {
  return useReducedMotion() ? SEM_MOVIMENTO : t
}
