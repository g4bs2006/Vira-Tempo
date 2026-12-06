import { useSyncExternalStore } from 'react'

const CONSULTA = '(max-width: 767px)'

function assinar(aviso: () => void) {
  const mq = window.matchMedia(CONSULTA)
  mq.addEventListener('change', aviso)
  return () => mq.removeEventListener('change', aviso)
}

/** Verdadeiro em telas de celular (abaixo de 768px). */
export function useEhCelular(): boolean {
  return useSyncExternalStore(
    assinar,
    () => window.matchMedia(CONSULTA).matches,
    () => false,
  )
}
