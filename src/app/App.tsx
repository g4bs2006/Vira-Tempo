import { MotionConfig } from 'motion/react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { TemaProvider, Toaster, TooltipProvider, useTema } from '@/shared/design-system'
import { EventosProvider, TelaAgenda } from '@/modules/agenda'
import { TelaMais } from '@/modules/ajustes'
import { TelaHoje } from '@/modules/hoje'
import {
  FecharBlocoProvider,
  PlanilhaProvider,
  RegistrarProvider,
  TelaDia,
} from '@/modules/planilha'
import { TarefasProvider, TelaTarefas } from '@/modules/tarefas'
import { repositorios } from './composicao'
import { Layout } from './layout'

function Provedores({ children }: { children: React.ReactNode }) {
  return (
    <PlanilhaProvider repositorios={repositorios.planilha}>
      <TarefasProvider repositorio={repositorios.tarefas}>
        <EventosProvider repositorio={repositorios.eventos}>
          <FecharBlocoProvider>
            <RegistrarProvider>{children}</RegistrarProvider>
          </FecharBlocoProvider>
        </EventosProvider>
      </TarefasProvider>
    </PlanilhaProvider>
  )
}

const rotas = createBrowserRouter([
  {
    element: (
      <Provedores>
        <Layout />
      </Provedores>
    ),
    children: [
      { path: '/', element: <TelaHoje /> },
      { path: '/dia/:dia?', element: <TelaDia /> },
      { path: '/agenda', element: <TelaAgenda /> },
      { path: '/tarefas', element: <TelaTarefas /> },
      { path: '/mais', element: <TelaMais /> },
      { path: '*', element: <TelaHoje /> },
    ],
  },
])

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
          <RouterProvider router={rotas} />
          <Notificacoes />
        </TooltipProvider>
      </MotionConfig>
    </TemaProvider>
  )
}
