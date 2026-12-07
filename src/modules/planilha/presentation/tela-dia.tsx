import { useEspacosOpcional } from '@/modules/espacos'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeftIcon, ChevronRightIcon, PalmtreeIcon, PlusIcon } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router'
import { Badge, Button, SeletorData, Skeleton, SUAVE, DURACAO } from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import {
  diferencaEmDias,
  ehDia,
  formatarDia,
  hoje as hojeSP,
  nomeRelativoDoDia,
  primeiraMaiuscula,
  somarDias,
  type Dia,
} from '@/shared/lib/datas'
import { useConsulta } from '@/shared/lib/use-consulta'
import { useEhCelular } from '@/shared/lib/use-eh-celular'
import { useState } from 'react'
import { lerDia } from '../application/casos'
import { alternarFolga, voltarFolga } from '../application/edicao'
import { toast } from 'sonner'
import { CartoesDoDia } from './cartoes-do-dia'
import { useAssinaturasPlanilha, usePlanilha } from './contexto'
import { PlanilhaDoDia } from './planilha-do-dia'
import { useRegistrar } from './registrar'

/** Tela Dia: a planilha (computador) ou os cartões (celular) de um dia. */
export function TelaDia() {
  // o dia vem do endereço atual: a tela fica congelada durante a transição entre
  // seções, e os parâmetros da rota congelariam junto (a troca de dia anima por dentro)
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const hoje = hojeSP()
  const doEndereco = /^\/dia\/([^/]+)/.exec(pathname)?.[1]
  const dia: Dia = doEndereco && ehDia(doEndereco) ? doEndereco : hoje
  const r = usePlanilha()
  const assinaturas = useAssinaturasPlanilha()
  const celular = useEhCelular()
  const registrarNovo = useRegistrar()
  const espacos = useEspacosOpcional()
  const { dados, carregando } = useConsulta(() => lerDia(r, dia), [dia], assinaturas)

  // Direção da animação: para a frente ou para trás no tempo.
  const [navegacao, setNavegacao] = useState({ dia, direcao: 1 })
  if (navegacao.dia !== dia) setNavegacao({ dia, direcao: dia > navegacao.dia ? 1 : -1 })
  const direcao = navegacao.direcao

  const irPara = (d: Dia) => navegar(d === hoje ? '/dia' : `/dia/${d}`)
  const relativo = nomeRelativoDoDia(dia, hoje)
  const distancia = diferencaEmDias(hoje, dia)

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Dia anterior"
            onClick={() => irPara(somarDias(dia, -1))}
          >
            <ChevronLeftIcon />
          </Button>
          <SeletorData valor={dia} aoMudar={(d) => d && irPara(d)} align="start">
            <button
              type="button"
              className="flex h-10 cursor-pointer flex-col justify-center rounded-md px-2 text-left transition-colors hover:bg-hover"
              aria-label="Escolher o dia"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={dia}
                  initial={{ opacity: 0, y: 6 * direcao }}
                  animate={{ opacity: 1, y: 0, transition: SUAVE }}
                  exit={{ opacity: 0, y: -6 * direcao, transition: { duration: DURACAO.saida } }}
                  className="block"
                >
                  <h1 className="text-xl leading-tight md:text-2xl">
                    {Math.abs(distancia) <= 1
                      ? relativo
                      : primeiraMaiuscula(formatarDia(dia, 'EEEE'))}
                    <span className="ml-2 text-texto-3">{formatarDia(dia, "d 'de' MMM")}</span>
                  </h1>
                </motion.span>
              </AnimatePresence>
            </button>
          </SeletorData>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Próximo dia"
            onClick={() => irPara(somarDias(dia, 1))}
          >
            <ChevronRightIcon />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          {dados?.periodo && (
            <Badge variant="outline">
              {dados.periodo.padrao ? 'Período padrão' : dados.periodo.nome}
            </Badge>
          )}
          {dados?.folga && (
            <Badge variant="atencao">
              <PalmtreeIcon />
              Folga{dados.folga.motivo ? ` · ${dados.folga.motivo}` : ''}
            </Badge>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {dados && (
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={!!dados.folga}
              onClick={() =>
                void alternarFolga(
                  r,
                  dia,
                  undefined,
                  espacos?.compartilhado ? espacos.eu : undefined,
                ).then(({ ligada, folga }) =>
                  toast(
                    ligada
                      ? 'Dia de folga: as metas não valem e não geram dívida'
                      : 'Folga desmarcada',
                    {
                      action: {
                        label: 'Desfazer',
                        onClick: () => void voltarFolga(r, folga, ligada),
                      },
                    },
                  ),
                )
              }
              className={cn('gap-1.5', dados.folga && 'text-atencao hover:text-atencao')}
            >
              <PalmtreeIcon />
              {dados.folga ? 'Tirar folga' : 'Folga'}
            </Button>
          )}
          {dia !== hoje && (
            <Button variant="outline" size="sm" onClick={() => irPara(hoje)}>
              Hoje
            </Button>
          )}
          {!celular && (
            <Button size="sm" onClick={() => registrarNovo({ dia })} className="gap-1.5">
              <PlusIcon />
              Registrar
            </Button>
          )}
        </div>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {carregando || !dados ? (
          <motion.div
            key="esqueleto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: DURACAO.saida } }}
          >
            {celular ? <EsqueletoCartoes /> : <EsqueletoPlanilha />}
          </motion.div>
        ) : (
          <motion.div
            key={dia}
            initial={{ opacity: 0, x: 16 * direcao }}
            animate={{ opacity: 1, x: 0, transition: SUAVE }}
            exit={{ opacity: 0, transition: { duration: DURACAO.saida } }}
          >
            {celular ? <CartoesDoDia dados={dados} /> : <PlanilhaDoDia dados={dados} />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function EsqueletoPlanilha() {
  return (
    <div className="flex flex-col gap-5" aria-busy>
      <div className="rounded-lg border border-linha bg-cartao p-3">
        <div className="flex gap-6">
          {[3, 1, 1, 2].map((n, i) => (
            <div key={i} className="flex flex-col gap-3">
              <Skeleton className="h-4 w-16" />
              <div className="flex gap-4">
                {Array.from({ length: n }, (_, j) => (
                  <div key={j} className="flex flex-col gap-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-7 w-24" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-start gap-3">
        <div className="w-[680px] rounded-lg border border-linha bg-cartao">
          <div className="flex h-11 items-center gap-2 border-b border-linha px-3">
            <Skeleton className="size-4" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="flex flex-col gap-3 p-3">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-[18px] rounded-full" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-14" />
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 flex-1" />
              </div>
            ))}
          </div>
        </div>
        {[0, 1].map((i) => (
          <div key={i} className={cn('w-[240px] rounded-lg border border-linha bg-cartao')}>
            <div className="flex h-11 items-center gap-2 border-b border-linha px-3">
              <Skeleton className="size-4" />
              <Skeleton className="h-4 w-20" />
            </div>
            <div className="flex flex-col gap-3 p-4">
              {Array.from({ length: 3 }, (_, j) => (
                <Skeleton key={j} className="h-4" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function EsqueletoCartoes() {
  return (
    <div className="flex flex-col gap-3" aria-busy>
      <div className="flex flex-col gap-3 rounded-xl border border-linha bg-cartao p-4">
        <Skeleton className="h-4 w-24" />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 flex-1" />
          </div>
        ))}
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl border border-linha bg-cartao p-4"
        >
          <Skeleton className="size-9 rounded-lg" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-10 w-20" />
        </div>
      ))}
    </div>
  )
}
