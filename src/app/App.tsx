import { useCallback, useEffect, useMemo, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import {
  Ampulheta,
  Button,
  TemaProvider,
  Toaster,
  TooltipProvider,
  useTema,
} from '@/shared/design-system'
import { SincronizacaoProvider } from '@/shared/infra/sincronizacao'
import { EventosProvider, TelaAgenda } from '@/modules/agenda'
import { TelaMais } from '@/modules/ajustes'
import { ContaProvider, criarContaSupabase, TelaEntrar, useConta } from '@/modules/conta'
import { TelaHoje, TelaVirar } from '@/modules/hoje'
import { TelaBoasVindas } from '@/modules/boas-vindas'
import {
  criarRepositorioEspacosExemplo,
  criarRepositorioEspacosSupabase,
  escolherEspaco,
  EspacosProvider,
  EU_EXEMPLO,
  lerEspacoAtivo,
  TelaConvite,
  TelaEspaco,
  type EspacoDoUsuario,
  type RepositorioEspacos,
} from '@/modules/espacos'
import { TelaFinancas } from '@/modules/financas'
import { TelaGraficos, TelaRevisao } from '@/modules/graficos'
import { LembretesProvider } from '@/modules/lembretes'
import {
  CronometroProvider,
  EdicaoProvider,
  FecharBlocoProvider,
  PlanilhaProvider,
  RegistrarProvider,
  TelaDia,
  TelaGrupos,
  TelaPlanilhas,
  TelaPeriodos,
} from '@/modules/planilha'
import { TarefasProvider, TelaTarefas } from '@/modules/tarefas'
import {
  garantirEspacoPessoal,
  MODO,
  repositoriosDaNuvem,
  repositoriosDeExemplo,
  type Repositorios,
} from './composicao'
import { Layout } from './layout'

function Aplicativo({ repositorios }: { repositorios: Repositorios }) {
  const rotas = useMemo(
    () =>
      createBrowserRouter([
        {
          element: (
            <SincronizacaoProvider fila={repositorios.fila}>
              <PlanilhaProvider repositorios={repositorios.planilha}>
                <TarefasProvider repositorio={repositorios.tarefas}>
                  <EventosProvider repositorio={repositorios.eventos}>
                    <LembretesProvider
                      repositorio={repositorios.lembretes}
                      notificador={repositorios.notificador}
                    >
                      <FecharBlocoProvider>
                        <RegistrarProvider>
                          <EdicaoProvider>
                            <CronometroProvider>
                              <Layout />
                            </CronometroProvider>
                          </EdicaoProvider>
                        </RegistrarProvider>
                      </FecharBlocoProvider>
                    </LembretesProvider>
                  </EventosProvider>
                </TarefasProvider>
              </PlanilhaProvider>
            </SincronizacaoProvider>
          ),
          children: [
            { path: '/', element: <TelaHoje /> },
            { path: '/dia/:dia?', element: <TelaDia /> },
            { path: '/agenda', element: <TelaAgenda /> },
            { path: '/financas/:mes?', element: <TelaFinancas /> },
            { path: '/planilhas/:grupoId?', element: <TelaPlanilhas /> },
            { path: '/virar', element: <TelaVirar /> },
            { path: '/boas-vindas', element: <TelaBoasVindas /> },
            { path: '/graficos', element: <TelaGraficos /> },
            { path: '/revisao', element: <TelaRevisao /> },
            { path: '/tarefas', element: <TelaTarefas /> },
            { path: '/mais', element: <TelaMais /> },
            { path: '/mais/periodos', element: <TelaPeriodos /> },
            { path: '/mais/grupos', element: <TelaGrupos /> },
            { path: '/mais/espaco', element: <TelaEspaco /> },
            { path: '/convite/:codigo', element: <TelaConvite /> },
            { path: '*', element: <TelaHoje /> },
          ],
        },
      ]),
    [repositorios],
  )
  return <RouterProvider router={rotas} />
}

/** Tela de espera: a ampulheta virando enquanto abre o espaço. */
function Abrindo({ erro, tentarDeNovo }: { erro?: boolean; tentarDeNovo?: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-pagina px-4" aria-busy={!erro}>
      <div className="flex flex-col items-center gap-4 text-center">
        <Ampulheta className="size-8 text-texto-2" virando={!erro} />
        <p className="text-sm text-texto-3">
          {erro ? 'Não deu para abrir o seu espaço. Confira a internet.' : 'Abrindo o seu espaço…'}
        </p>
        {erro && tentarDeNovo && (
          <Button variant="outline" onClick={tentarDeNovo}>
            Tentar de novo
          </Button>
        )}
      </div>
    </div>
  )
}

/** Abre um espaço: monta os repositórios dele e o app. Trocar de espaço remonta (key). */
function EspacoAberto({
  abrir,
  espaco,
  eu,
}: {
  abrir: (e: EspacoDoUsuario, eu: string) => Promise<Repositorios>
  espaco: EspacoDoUsuario
  eu: string
}) {
  const [estado, setEstado] = useState<{
    tentativa: number
    repositorios?: Repositorios
    erro?: boolean
  }>({
    tentativa: 0,
  })
  useEffect(() => {
    let vivo = true
    abrir(espaco, eu).then(
      (repositorios) => vivo && setEstado((e) => ({ ...e, repositorios, erro: false })),
      () => vivo && setEstado((e) => ({ ...e, erro: true })),
    )
    return () => {
      vivo = false
    }
  }, [abrir, espaco, eu, estado.tentativa])
  if (estado.repositorios) return <Aplicativo repositorios={estado.repositorios} />
  return (
    <Abrindo
      erro={estado.erro}
      tentarDeNovo={() => setEstado((e) => ({ ...e, erro: false, tentativa: e.tentativa + 1 }))}
    />
  )
}

/** Escolhe o espaço (o último aberto neste aparelho, ou o pessoal) e o mantém trocável. */
function Espacos({
  repositorio,
  eu,
  preparar,
  abrir,
}: {
  repositorio: RepositorioEspacos
  eu: string
  preparar?: () => Promise<void>
  abrir: (e: EspacoDoUsuario, eu: string) => Promise<Repositorios>
}) {
  const [inicio, setInicio] = useState<{ lista: EspacoDoUsuario[]; atual: string } | null>(null)
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  useEffect(() => {
    let vivo = true
    ;(async () => {
      // o pessoal é criado na primeira vez; sem internet, segue com a lista guardada
      await preparar?.().catch(() => {})
      const lista = await repositorio.meusEspacos()
      const atual = escolherEspaco(lista, lerEspacoAtivo())
      if (!atual) throw new Error('sem espaço')
      if (vivo) setInicio({ lista, atual: atual.id })
    })().catch(() => vivo && setErro(true))
    return () => {
      vivo = false
    }
  }, [repositorio, preparar, tentativa])
  const trocar = useCallback(
    (id: string) =>
      void repositorio
        .meusEspacos()
        .catch(() => inicio?.lista ?? [])
        .then((lista) => setInicio({ lista, atual: id })),
    [repositorio, inicio],
  )
  if (!inicio)
    return (
      <Abrindo
        erro={erro}
        tentarDeNovo={() => {
          setErro(false)
          setTentativa((t) => t + 1)
        }}
      />
    )
  const espaco = inicio.lista.find((e) => e.id === inicio.atual) ?? inicio.lista[0]!
  return (
    <EspacosProvider
      key={espaco.id}
      repositorio={repositorio}
      eu={eu}
      listaInicial={inicio.lista}
      atualId={espaco.id}
      aoTrocar={trocar}
    >
      <EspacoAberto key={espaco.id} abrir={abrir} espaco={espaco} eu={eu} />
    </EspacosProvider>
  )
}

const espacosDaNuvem = MODO === 'nuvem' ? criarRepositorioEspacosSupabase() : null
const espacosDeExemplo = MODO === 'exemplo' ? criarRepositorioEspacosExemplo() : null
const abrirNaNuvem = (e: EspacoDoUsuario, eu: string) => repositoriosDaNuvem(e, eu)
const abrirExemplo = async (e: EspacoDoUsuario) => repositoriosDeExemplo(e.id)

function Portao() {
  const conta = useConta()
  if (!conta || conta.sessao === undefined) return <Abrindo />
  if (!conta.sessao) return <TelaEntrar />
  return (
    <Espacos
      key={conta.sessao.usuarioId}
      repositorio={espacosDaNuvem!}
      eu={conta.sessao.usuarioId}
      preparar={garantirEspacoPessoal}
      abrir={abrirNaNuvem}
    />
  )
}

const contaSupabase = MODO === 'nuvem' ? criarContaSupabase() : null

function Notificacoes() {
  const { efetivo } = useTema()
  return (
    <Toaster
      theme={efetivo === 'escuro' ? 'dark' : 'light'}
      position="bottom-center"
      offset={{ bottom: 24 }}
      mobileOffset={{ bottom: 'calc(84px + env(safe-area-inset-bottom))' }}
    />
  )
}

export function App() {
  return (
    <TemaProvider>
      {/* prefers-reduced-motion: sem movimento, só opacidade */}
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          {espacosDeExemplo ? (
            <Espacos repositorio={espacosDeExemplo} eu={EU_EXEMPLO} abrir={abrirExemplo} />
          ) : (
            <ContaProvider repositorio={contaSupabase!}>
              <Portao />
            </ContaProvider>
          )}
          <Notificacoes />
        </TooltipProvider>
      </MotionConfig>
    </TemaProvider>
  )
}
