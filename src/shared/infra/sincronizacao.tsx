import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react'
import type { Fila } from './fila'

const Contexto = createContext<Fila | null>(null)

export function SincronizacaoProvider({
  fila,
  children,
}: {
  fila: Fila | null
  children: ReactNode
}) {
  return <Contexto.Provider value={fila}>{children}</Contexto.Provider>
}

const nada = () => () => {}

/** Quantas mudanças ainda não subiram; null quando não há nuvem (modo de exemplo). */
export function usePendentes(): number | null {
  const fila = useContext(Contexto)
  return useSyncExternalStore(fila?.assinar ?? nada, () => (fila ? fila.quantas() : null))
}
