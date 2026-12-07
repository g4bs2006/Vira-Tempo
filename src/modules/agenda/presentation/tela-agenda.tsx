import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CalendarPlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  LayersIcon,
  LayoutTemplateIcon,
} from 'lucide-react'
import { useSearchParams } from 'react-router'
import {
  Button,
  Folha,
  Skeleton,
  ToggleGroup,
  ToggleGroupItem,
  DURACAO,
  MOLA,
  SUAVE,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import {
  ehDia,
  formatarDia,
  hoje as hojeSP,
  inicioDaSemana,
  inicioDoMes,
  intervaloDeDias,
  primeiraMaiuscula,
  somarDias,
  somarMeses,
  type Dia,
} from '@/shared/lib/datas'
import { formatarHorario } from '@/shared/lib/horario'
import { useConsulta } from '@/shared/lib/use-consulta'
import { useEhCelular } from '@/shared/lib/use-eh-celular'
import { toast } from 'sonner'
import {
  formatarQuantidade,
  lerCobertura,
  lerIntervalo,
  moverBloco,
  planejarNoHorario,
  useAssinaturasPlanilha,
  usePlanilha,
  useRegistrar,
} from '@/modules/planilha'
import { ArrasteProvider } from './arraste'
import { FolhaModelos } from './modelos'
import { PaletaDeGrupos } from './paleta'
import { FiltroPessoa, useEspacosOpcional } from '@/modules/espacos'
import { useRepositorioTarefas } from '@/modules/tarefas'
import type { Visao } from '../domain/grade'
import type { Evento } from '../domain/evento'
import { useRepositorioEventos } from './contexto'
import { FolhaEvento } from './folha-evento'
import { GradeDeHoras } from './grade-horas'
import { VisaoMes } from './visao-mes'

function diasDaVisao(visao: Visao, ref: Dia, celular: boolean): Dia[] {
  if (visao === 'dia') return [ref]
  if (visao === 'dias') return intervaloDeDias(ref, somarDias(ref, celular ? 2 : 3))
  if (visao === 'semana')
    return intervaloDeDias(inicioDaSemana(ref), somarDias(inicioDaSemana(ref), 6))
  const inicio = inicioDaSemana(inicioDoMes(ref))
  return intervaloDeDias(inicio, somarDias(inicio, 41))
}

function andar(visao: Visao, ref: Dia, sentido: 1 | -1, celular: boolean): Dia {
  if (visao === 'dia') return somarDias(ref, sentido)
  if (visao === 'dias') return somarDias(ref, sentido * (celular ? 3 : 4))
  if (visao === 'semana') return somarDias(ref, sentido * 7)
  return somarMeses(inicioDoMes(ref), sentido)
}

function tituloDaVisao(visao: Visao, dias: Dia[], ref: Dia): string {
  if (visao === 'dia') return primeiraMaiuscula(formatarDia(ref, "EEEE, d 'de' MMM"))
  if (visao === 'mes') return primeiraMaiuscula(formatarDia(ref, "MMMM 'de' yyyy"))
  const a = dias[0]!
  const b = dias.at(-1)!
  return a.slice(0, 7) === b.slice(0, 7)
    ? `${formatarDia(a, 'd')} – ${formatarDia(b, "d 'de' MMM")}`
    : `${formatarDia(a, "d 'de' MMM")} – ${formatarDia(b, "d 'de' MMM")}`
}

/** Agenda: dia, 4 dias (3 no celular), semana e mês. Eventos, blocos e tarefas. */
export function TelaAgenda() {
  const celular = useEhCelular()
  const hoje = hojeSP()
  const [params, setParams] = useSearchParams()
  const pedida = params.get('v') as Visao | null
  const opcoes: { valor: Visao; rotulo: string }[] = celular
    ? [
        { valor: 'dia', rotulo: 'Dia' },
        { valor: 'dias', rotulo: '3 dias' },
        { valor: 'mes', rotulo: 'Mês' },
      ]
    : [
        { valor: 'dia', rotulo: 'Dia' },
        { valor: 'dias', rotulo: '4 dias' },
        { valor: 'semana', rotulo: 'Semana' },
        { valor: 'mes', rotulo: 'Mês' },
      ]
  const visao: Visao =
    pedida && opcoes.some((o) => o.valor === pedida) ? pedida : celular ? 'dias' : 'semana'
  const refParam = params.get('d')
  const ref: Dia = refParam && ehDia(refParam) ? refParam : hoje
  const dias = diasDaVisao(visao, ref, celular)
  const de = dias[0]!
  const ate = dias.at(-1)!

  const [navegacao, setNavegacao] = useState({ chave: '', direcao: 1 })
  const chave = `${visao}:${de}`
  if (navegacao.chave !== chave)
    setNavegacao({ chave, direcao: de >= (navegacao.chave.split(':')[1] ?? de) ? 1 : -1 })

  const mudar = (v: Visao, d: Dia) => setParams({ v, d }, { replace: true })

  const r = usePlanilha()
  const tarefas = useRepositorioTarefas()
  const eventos = useRepositorioEventos()
  const assinaturas = useAssinaturasPlanilha()
  const registrar = useRegistrar()
  const { dados, carregando } = useConsulta(
    async () => {
      const [ev, planilha, ts, cobertura] = await Promise.all([
        eventos.eventos(de, ate),
        lerIntervalo(r, de, ate),
        tarefas.listar(),
        visao === 'mes' ? null : lerCobertura(r, dias, hoje),
      ])
      return { eventos: ev, planilha, tarefas: ts, cobertura }
    },
    [de, ate, visao],
    [...assinaturas, eventos.assinar, tarefas.assinar],
  )

  // espaço compartilhado: ver os blocos de uma pessoa só (decisão 0013)
  const espacos = useEspacosOpcional()
  const [pessoa, setPessoa] = useState<string | null>(null)
  const vistos = useMemo(
    () =>
      dados && pessoa
        ? {
            ...dados,
            planilha: {
              ...dados.planilha,
              entradas: dados.planilha.entradas.filter((e) => e.autorId === pessoa),
            },
          }
        : dados,
    [dados, pessoa],
  )

  const [folhaEvento, setFolhaEvento] = useState<{
    chave: number
    evento?: Evento
    dia: Dia
    inicio?: number
  } | null>(null)
  const [eventoAberto, setEventoAberto] = useState(false)
  const [vazio, setVazio] = useState<{ dia: Dia; minutos: number } | null>(null)
  const [vazioAberto, setVazioAberto] = useState(false)
  const [modelosAbertos, setModelosAbertos] = useState(false)
  const abrirEvento = (e: { evento?: Evento; dia: Dia; inicio?: number }) => {
    setFolhaEvento({ chave: Date.now(), ...e })
    setEventoAberto(true)
  }

  // arrastar: mover blocos (mesma duração) e soltar grupos da paleta, sempre com Desfazer
  const arraste = useMemo(
    () => ({
      mover: (id: string, dia: Dia, inicio: number) =>
        void moverBloco(r, id, { dia, inicio }).then((antes) => {
          if (!antes) return
          toast(`Movido para ${formatarDia(dia, 'EEE')} às ${formatarHorario(inicio)}`, {
            action: {
              label: 'Desfazer',
              onClick: () =>
                void moverBloco(r, id, { dia: antes.dia, inicio: antes.inicio ?? inicio }),
            },
          })
        }),
      soltarGrupo: (grupoId: string, dia: Dia, inicio: number) =>
        void planejarNoHorario(r, grupoId, dia, inicio).then((e) => {
          if (e)
            toast('Bloco planejado', {
              action: { label: 'Desfazer', onClick: () => void r.entradas.excluir(e.id) },
            })
        }),
    }),
    [r],
  )

  return (
    <ArrasteProvider value={arraste}>
      <div className="flex h-[calc(100dvh-124px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col gap-3 md:h-[calc(100dvh-4rem)] md:gap-4">
        <header className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1 max-md:basis-full">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Anterior"
              onClick={() => mudar(visao, andar(visao, ref, -1, celular))}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Próximo"
              onClick={() => mudar(visao, andar(visao, ref, 1, celular))}
            >
              <ChevronRightIcon />
            </Button>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.h1
                key={chave}
                initial={{ opacity: 0, y: 6 * navegacao.direcao }}
                animate={{ opacity: 1, y: 0, transition: SUAVE }}
                exit={{
                  opacity: 0,
                  y: -6 * navegacao.direcao,
                  transition: { duration: DURACAO.saida },
                }}
                className="truncate pl-1 text-xl md:text-2xl"
              >
                {tituloDaVisao(visao, dias, ref)}
              </motion.h1>
            </AnimatePresence>
          </div>
          <div className="flex items-center gap-2">
            {!dias.includes(hoje) && (
              <Button variant="outline" size="sm" onClick={() => mudar(visao, hoje)}>
                Hoje
              </Button>
            )}
            <ToggleGroup
              type="single"
              value={visao}
              onValueChange={(v) => v && mudar(v as Visao, ref)}
              aria-label="Visão"
            >
              {opcoes.map((o) => (
                <ToggleGroupItem key={o.valor} value={o.valor} className="px-2.5 md:px-3">
                  {visao === o.valor && (
                    <motion.span
                      layoutId="visao-agenda"
                      transition={MOLA}
                      className="absolute inset-0 rounded-md bg-cartao shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--linha)]"
                    />
                  )}
                  <span className="relative">{o.rotulo}</span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Button
              variant="outline"
              size={celular ? 'icon' : 'default'}
              onClick={() => setModelosAbertos(true)}
              aria-label="Modelos"
            >
              <LayoutTemplateIcon />
              {!celular && 'Modelos'}
            </Button>
            <Button
              size={celular ? 'icon' : 'default'}
              onClick={() => abrirEvento({ dia: visao === 'mes' ? hoje : ref })}
              aria-label="Novo evento"
            >
              <CalendarPlusIcon />
              {!celular && 'Evento'}
            </Button>
          </div>
        </header>

        {espacos?.compartilhado && (
          <FiltroPessoa valor={pessoa} aoMudar={setPessoa} rotulo="Blocos de quem" />
        )}
        {dados && visao !== 'mes' && (
          <div className="flex flex-col gap-2">
            {!celular && (
              <PaletaDeGrupos
                grupos={dados.planilha.grupos.filter(
                  (g) => g.tipo === 'repetivel' && dados.planilha.acompanhados.has(g.id),
                )}
                aoTocar={(grupoId) => registrar({ grupoId, dia: ref, planejar: true })}
              />
            )}
            {dados.cobertura && dados.cobertura.semana.length > 0 && (
              <p
                className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-texto-3"
                data-cobertura-semana
              >
                <span className="text-texto-4">Na semana, falta planejar:</span>
                {dados.cobertura.semana.map((c) => (
                  <span key={c.meta.id} className="text-atencao tabular-nums">
                    {c.meta.nome} {formatarQuantidade(c.campo, c.falta, c.meta.agregacao)}
                    {c.meta.agregacao === 'contagem' ? (c.falta === 1 ? ' vez' : ' vezes') : ''}
                  </span>
                ))}
              </p>
            )}
          </div>
        )}

        <div className="relative flex min-h-0 flex-1 flex-col">
          <AnimatePresence mode="wait" initial={false}>
            {carregando || !dados ? (
              <motion.div
                key="esqueleto"
                exit={{ opacity: 0, transition: { duration: DURACAO.saida } }}
                className="flex flex-1 flex-col gap-2 rounded-xl border border-linha bg-cartao p-3"
                aria-busy
              >
                <Skeleton className="h-10" />
                {Array.from({ length: 6 }, (_, i) => (
                  <Skeleton key={i} className={cn('h-12', i % 2 && 'w-2/3')} />
                ))}
              </motion.div>
            ) : (
              <motion.div
                key={chave}
                initial={{ opacity: 0, x: 20 * navegacao.direcao }}
                animate={{ opacity: 1, x: 0, transition: SUAVE }}
                exit={{ opacity: 0, transition: { duration: DURACAO.saida } }}
                className="flex min-h-0 flex-1 flex-col"
              >
                {visao === 'mes' ? (
                  <VisaoMes
                    dias={dias}
                    mes={ref.slice(0, 7)}
                    dados={vistos!}
                    hoje={hoje}
                    celular={celular}
                  />
                ) : (
                  <GradeDeHoras
                    dias={dias}
                    dados={vistos!}
                    hoje={hoje}
                    cobertura={dados.cobertura?.porDia}
                    aoAbrirEvento={(evento) => abrirEvento({ evento, dia: evento.dia })}
                    aoTocarVazio={(dia, minutos) => {
                      setVazio({ dia, minutos })
                      setVazioAberto(true)
                    }}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <FolhaModelos
          aberta={modelosAbertos}
          aoMudarAberta={setModelosAbertos}
          dia={visao === 'mes' ? hoje : ref}
        />
        {folhaEvento && (
          <FolhaEvento
            key={folhaEvento.chave}
            aberta={eventoAberto}
            aoMudarAberta={setEventoAberto}
            evento={folhaEvento.evento}
            dia={folhaEvento.dia}
            inicio={folhaEvento.inicio}
          />
        )}
        {vazio && (
          <Folha
            aberta={vazioAberto}
            aoMudarAberta={setVazioAberto}
            titulo={`${primeiraMaiuscula(formatarDia(vazio.dia, "EEEE, d 'de' MMM"))} às ${formatarHorario(vazio.minutos)}`}
            className="md:max-w-sm"
          >
            <div className="grid grid-cols-2 gap-2 pb-2">
              {[
                {
                  rotulo: 'Planejar um bloco',
                  desc: 'estudo, treino…',
                  icone: LayersIcon,
                  acao: () => registrar({ dia: vazio.dia, inicio: vazio.minutos, planejar: true }),
                },
                {
                  rotulo: 'Novo evento',
                  desc: 'compromisso',
                  icone: ClockIcon,
                  acao: () => abrirEvento({ dia: vazio.dia, inicio: vazio.minutos }),
                },
              ].map((o) => (
                <button
                  key={o.rotulo}
                  type="button"
                  onClick={() => {
                    setVazioAberto(false)
                    o.acao()
                  }}
                  className="flex cursor-pointer flex-col items-start gap-2 rounded-lg border border-linha p-3 text-left transition-colors hover:bg-hover"
                >
                  <o.icone className="size-4 text-texto-3" />
                  <span className="text-sm">{o.rotulo}</span>
                  <span className="text-[12px] text-texto-4">{o.desc}</span>
                </button>
              ))}
            </div>
          </Folha>
        )}
      </div>
    </ArrasteProvider>
  )
}
