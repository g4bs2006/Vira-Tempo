import { createContext, useContext, type ReactNode } from 'react'
import type { Notificador, RepositorioLembretes } from '../application/repositorio'

const Contexto = createContext<{
  repositorio: RepositorioLembretes
  notificador: Notificador
} | null>(null)

export function LembretesProvider({
  repositorio,
  notificador,
  children,
}: {
  repositorio: RepositorioLembretes
  notificador: Notificador
  children: ReactNode
}) {
  return <Contexto.Provider value={{ repositorio, notificador }}>{children}</Contexto.Provider>
}

export function useLembretes() {
  const c = useContext(Contexto)
  if (!c) throw new Error('useLembretes fora do LembretesProvider')
  return c
}
