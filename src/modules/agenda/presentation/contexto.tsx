import { createContext, useContext, type ReactNode } from 'react'
import type { RepositorioEventos } from '../application/repositorio'

const Contexto = createContext<RepositorioEventos | null>(null)

export function EventosProvider({
  repositorio,
  children,
}: {
  repositorio: RepositorioEventos
  children: ReactNode
}) {
  return <Contexto.Provider value={repositorio}>{children}</Contexto.Provider>
}

export function useRepositorioEventos(): RepositorioEventos {
  const r = useContext(Contexto)
  if (!r) throw new Error('useRepositorioEventos fora do EventosProvider')
  return r
}
