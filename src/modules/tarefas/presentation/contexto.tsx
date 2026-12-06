import { createContext, useContext, type ReactNode } from 'react'
import type { RepositorioTarefas } from '../application/repositorio'

const Contexto = createContext<RepositorioTarefas | null>(null)

export function TarefasProvider({
  repositorio,
  children,
}: {
  repositorio: RepositorioTarefas
  children: ReactNode
}) {
  return <Contexto.Provider value={repositorio}>{children}</Contexto.Provider>
}

export function useRepositorioTarefas(): RepositorioTarefas {
  const r = useContext(Contexto)
  if (!r) throw new Error('useRepositorioTarefas fora do TarefasProvider')
  return r
}
