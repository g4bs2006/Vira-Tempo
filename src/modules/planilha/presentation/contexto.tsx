import { createContext, useContext, type ReactNode } from 'react'
import type { RepositoriosPlanilha } from '../application/repositorios'

const Contexto = createContext<RepositoriosPlanilha | null>(null)

export function PlanilhaProvider({
  repositorios,
  children,
}: {
  repositorios: RepositoriosPlanilha
  children: ReactNode
}) {
  return <Contexto.Provider value={repositorios}>{children}</Contexto.Provider>
}

export function usePlanilha(): RepositoriosPlanilha {
  const r = useContext(Contexto)
  if (!r) throw new Error('usePlanilha fora do PlanilhaProvider')
  return r
}

/** As funções de assinatura dos repositórios, para o useConsulta. */
export function useAssinaturasPlanilha() {
  const r = usePlanilha()
  return [r.entradas.assinar, r.periodos.assinar, r.biblioteca.assinar]
}
