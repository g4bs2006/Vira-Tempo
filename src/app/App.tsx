import { useEffect, useMemo, useState } from 'react'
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
  TelaPeriodos,
} from '@/modules/planilha'
import { TarefasProvider, TelaTarefas } from '@/modules/tarefas'
import { MODO, repositoriosDaNuvem, repositoriosDeExemplo, type Repositorios } from './composicao'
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
            { path: '/virar', element: <TelaVirar /> },
            { path: '/boas-vindas', element: <TelaBoasVindas /> },
            { path: '/graficos', element: <TelaGraficos /> },
            { path: '/revisao', element: <TelaRevisao /> },
            { path: '/tarefas', element: <TelaTarefas /> },
            { path: '/mais', element: <TelaMais /> },
            { path: '/mais/periodos', element: <TelaPeriodos /> },
            { path: '/mais/grupos', element: <TelaGrupos /> },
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

function EspacoNaNuvem({ usuarioId }: { usuarioId: string }) {
  const [estado, setEstado] = useState<{
    usuarioId: string
    tentativa: number
    repositorios?: Repositorios
    erro?: boolean
  }>({
    usuarioId,
    tentativa: 0,
  })
  if (estado.usuarioId !== usuarioId) setEstado({ usuarioId, tentativa: 0 })
  useEffect(() => {
    let vivo = true
    repositoriosDaNuvem().then(
      (repositorios) => vivo && setEstado((e) => ({ ...e, repositorios, erro: false })),
      () => vivo && setEstado((e) => ({ ...e, erro: true })),
    )
    return () => {
      vivo = false
    }
  }, [usuarioId, estado.tentativa])
  if (estado.repositorios) return <Aplicativo repositorios={estado.repositorios} />
  return (
    <Abrindo
      erro={estado.erro}
      tentarDeNovo={() => setEstado((e) => ({ ...e, erro: false, tentativa: e.tentativa + 1 }))}
    />
  )
}

function Portao() {
  const conta = useConta()
  if (!conta || conta.sessao === undefined) return <Abrindo />
  if (!conta.sessao) return <TelaEntrar />
  return <EspacoNaNuvem key={conta.sessao.usuarioId} usuarioId={conta.sessao.usuarioId} />
}

const contaSupabase = MODO === 'nuvem' ? criarContaSupabase() : null
const exemplo = MODO === 'exemplo' ? repositoriosDeExemplo() : null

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
          {exemplo ? (
            <Aplicativo repositorios={exemplo} />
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
