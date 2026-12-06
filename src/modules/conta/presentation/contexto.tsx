import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { RepositorioConta } from '../application/repositorio'
import type { Sessao } from '../domain/conta'

interface ValorConta {
  repositorio: RepositorioConta
  /** undefined enquanto lê a sessão guardada. */
  sessao: Sessao | null | undefined
}

const Contexto = createContext<ValorConta | null>(null)

export function ContaProvider({
  repositorio,
  children,
}: {
  repositorio: RepositorioConta
  children: ReactNode
}) {
  const [sessao, setSessao] = useState<Sessao | null | undefined>(undefined)
  useEffect(() => {
    let vivo = true
    void repositorio.sessao().then((s) => vivo && setSessao(s))
    const desfazer = repositorio.assinar((s) => setSessao(s))
    return () => {
      vivo = false
      desfazer()
    }
  }, [repositorio])
  const valor = useMemo(() => ({ repositorio, sessao }), [repositorio, sessao])
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

/** A conta de quem está usando; null no modo de exemplo (sem login). */
export function useConta(): ValorConta | null {
  return useContext(Contexto)
}
