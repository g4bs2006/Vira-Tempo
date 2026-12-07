import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { RepositorioEspacos } from '../application/repositorio'
import { ordenarMembros, type EspacoDoUsuario, type Membro } from '../domain/espaco'

const CHAVE_ATIVO = 'vira-tempo:espaco-ativo'
const chaveMembros = (id: string) => `vira-tempo:membros:${id}`

/** O espaço aberto da última vez neste aparelho. */
export function lerEspacoAtivo(): string | null {
  try {
    return localStorage.getItem(CHAVE_ATIVO)
  } catch {
    return null
  }
}

export function guardarEspacoAtivo(id: string) {
  try {
    localStorage.setItem(CHAVE_ATIVO, id)
  } catch {
    /* sem armazenamento: abre o pessoal na próxima */
  }
}

/** Escolhe o espaço a abrir: o guardado, se a pessoa ainda é membro; senão o pessoal. */
export function escolherEspaco(
  lista: EspacoDoUsuario[],
  guardado: string | null,
): EspacoDoUsuario | undefined {
  return lista.find((e) => e.id === guardado) ?? lista.find((e) => e.pessoal) ?? lista[0]
}

interface ValorEspacos {
  repositorio: RepositorioEspacos
  lista: EspacoDoUsuario[]
  atual: EspacoDoUsuario
  /** Membros ativos do espaço aberto, o dono primeiro. */
  membros: Membro[]
  /** Todos, inclusive quem saiu (para mostrar o nome em registros antigos). */
  todos: Membro[]
  /** Quem está usando o app. */
  eu: string
  /** Compartilhado com mais alguém: mostra "quem fez", Eu/Todos etc. */
  compartilhado: boolean
  nomeDe: (usuarioId: string | null | undefined) => string
  membroDe: (usuarioId: string | null | undefined) => Membro | undefined
  trocar: (id: string) => void
  recarregar: () => Promise<void>
  /** A minha foto de perfil (a mesma em todos os espaços). */
  minhaFoto: string | null
  mudarFoto: (imagem: Blob) => Promise<void>
  tirarFoto: () => Promise<void>
}

const Contexto = createContext<ValorEspacos | null>(null)

export function useEspacos(): ValorEspacos {
  const v = useContext(Contexto)
  if (!v) throw new Error('useEspacos fora do EspacosProvider')
  return v
}

/** Para telas que funcionam com ou sem espaços (testes de módulo, exemplo antigo). */
export function useEspacosOpcional(): ValorEspacos | null {
  return useContext(Contexto)
}

export function EspacosProvider({
  repositorio,
  eu,
  listaInicial,
  atualId,
  aoTrocar,
  children,
}: {
  repositorio: RepositorioEspacos
  eu: string
  listaInicial: EspacoDoUsuario[]
  atualId: string
  aoTrocar: (id: string) => void
  children: ReactNode
}) {
  const [lista, setLista] = useState(listaInicial)
  const [todos, setTodos] = useState<Membro[]>(() => {
    try {
      const t = localStorage.getItem(chaveMembros(atualId))
      return t ? (JSON.parse(t) as Membro[]) : []
    } catch {
      return []
    }
  })

  const [minhaFoto, setMinhaFoto] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    void repositorio
      .minhaFoto()
      .catch(() => null)
      .then((f) => vivo && setMinhaFoto(f))
    return () => {
      vivo = false
    }
  }, [repositorio])

  const recarregar = useCallback(async () => {
    const [l, m] = await Promise.all([
      repositorio.meusEspacos().catch(() => null),
      repositorio.membros(atualId).catch(() => null),
    ])
    if (l) setLista(l)
    if (m) {
      setTodos(m)
      try {
        localStorage.setItem(chaveMembros(atualId), JSON.stringify(m))
      } catch {
        /* sem armazenamento */
      }
    }
  }, [repositorio, atualId])

  useEffect(() => {
    let vivo = true
    const buscar = () =>
      void Promise.resolve().then(() => {
        if (vivo) return recarregar()
      })
    buscar()
    const parar = repositorio.ouvirMembros(atualId, buscar)
    return () => {
      vivo = false
      parar()
    }
  }, [repositorio, atualId, recarregar])

  const atual = lista.find((e) => e.id === atualId) ?? listaInicial.find((e) => e.id === atualId)!
  const valor = useMemo<ValorEspacos>(() => {
    const membros = ordenarMembros(todos)
    const membroDe = (id: string | null | undefined) =>
      id ? todos.find((m) => m.usuarioId === id) : undefined
    return {
      repositorio,
      lista,
      atual,
      membros,
      todos,
      eu,
      compartilhado: !atual.pessoal,
      membroDe,
      nomeDe: (id) => (id ? (membroDe(id)?.nome ?? 'Alguém') : 'Alguém'),
      trocar: (id) => {
        guardarEspacoAtivo(id)
        aoTrocar(id)
      },
      recarregar,
      minhaFoto,
      mudarFoto: async (imagem) => {
        setMinhaFoto(await repositorio.mudarFoto(imagem))
        await recarregar()
      },
      tirarFoto: async () => {
        await repositorio.tirarFoto()
        setMinhaFoto(null)
        await recarregar()
      },
    }
  }, [repositorio, lista, atual, todos, eu, aoTrocar, recarregar, minhaFoto])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}
