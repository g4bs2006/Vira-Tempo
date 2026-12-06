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

function assinarConexao(aviso: () => void) {
  window.addEventListener('online', aviso)
  window.addEventListener('offline', aviso)
  return () => {
    window.removeEventListener('online', aviso)
    window.removeEventListener('offline', aviso)
  }
}

export type EstadoDaSincronizacao =
  'sem-nuvem' | 'em-dia' | 'enviando' | 'sem-internet' | 'com-erro'

/** O estado da sincronização, para mostrar quando importa. */
export function useEstadoDaSincronizacao(): { estado: EstadoDaSincronizacao; pendentes: number } {
  const fila = useContext(Contexto)
  const pendentes = usePendentes()
  const online = useSyncExternalStore(
    assinarConexao,
    () => navigator.onLine,
    () => true,
  )
  const erro = useSyncExternalStore(fila?.assinar ?? nada, () => (fila ? fila.erro() : null))
  if (!fila || pendentes == null) return { estado: 'sem-nuvem', pendentes: 0 }
  if (!online) return { estado: 'sem-internet', pendentes }
  if (erro && pendentes > 0) return { estado: 'com-erro', pendentes }
  return { estado: pendentes > 0 ? 'enviando' : 'em-dia', pendentes }
}
