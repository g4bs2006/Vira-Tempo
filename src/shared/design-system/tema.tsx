import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'

export type Tema = 'claro' | 'escuro' | 'sistema'

const CHAVE = 'vira-tempo:tema'
const CONSULTA = '(prefers-color-scheme: dark)'

function lerTemaSalvo(): Tema {
  try {
    const v = localStorage.getItem(CHAVE)
    if (v === 'claro' || v === 'escuro' || v === 'sistema') return v
  } catch {
    /* sem armazenamento: segue o sistema */
  }
  return 'sistema'
}

function assinarSistema(aviso: () => void) {
  const mq = window.matchMedia(CONSULTA)
  mq.addEventListener('change', aviso)
  return () => mq.removeEventListener('change', aviso)
}

interface ValorTema {
  tema: Tema
  efetivo: 'claro' | 'escuro'
  mudarTema: (t: Tema) => void
}

const ContextoTema = createContext<ValorTema | null>(null)

export function TemaProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(lerTemaSalvo)
  const sistemaEscuro = useSyncExternalStore(
    assinarSistema,
    () => window.matchMedia(CONSULTA).matches,
    () => false,
  )
  const efetivo = tema === 'sistema' ? (sistemaEscuro ? 'escuro' : 'claro') : tema

  useEffect(() => {
    const raiz = document.documentElement
    raiz.classList.toggle('dark', efetivo === 'escuro')
    raiz.style.colorScheme = efetivo === 'escuro' ? 'dark' : 'light'
    const cor = getComputedStyle(raiz).getPropertyValue('--pagina').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', cor || '#f5f5f5')
  }, [efetivo])

  const valor = useMemo<ValorTema>(
    () => ({
      tema,
      efetivo,
      mudarTema: (t) => {
        setTema(t)
        try {
          localStorage.setItem(CHAVE, t)
        } catch {
          /* ignora */
        }
      },
    }),
    [tema, efetivo],
  )
  return <ContextoTema.Provider value={valor}>{children}</ContextoTema.Provider>
}

export function useTema(): ValorTema {
  const v = useContext(ContextoTema)
  if (!v) throw new Error('useTema fora do TemaProvider')
  return v
}
