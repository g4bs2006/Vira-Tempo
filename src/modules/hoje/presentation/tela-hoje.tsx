import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRightIcon,
  ArrowUpDownIcon,
  CalendarClockIcon,
  ChartColumnIcon,
  PalmtreeIcon,
  PlusIcon,
  TableIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import {
  Ampulheta,
  Badge,
  Button,
  Chip,
  Skeleton,
  CASCATA,
  SUAVE,
  DURACAO,
  FILHO_DA_CASCATA,
  ITEM_DE_LISTA,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/design-system'
import {
  diferencaEmDias,
  formatarDia,
  hoje as hojeSP,
  minutosAgora,
  primeiraMaiuscula,
} from '@/shared/lib/datas'
import { cn } from '@/shared/lib/cn'
import { formatarHorario } from '@/shared/lib/horario'
import { useConsulta } from '@/shared/lib/use-consulta'
import { useEhCelular } from '@/shared/lib/use-eh-celular'
import {
  BotoesFecharBloco,
  blocosSeguintes,
  classeDaCor,
  IconeGrupo,
  lerDia,
  lerMetasDoDia,
  proximoBloco,
  textoHorario,
  useAssinaturasPlanilha,
  usePlanilha,
  useRegistrar,
  useEdicao,
  type Campo,
  type DadosDoDia,
} from '@/modules/planilha'
import { useEspacosOpcional } from '@/modules/espacos'
import { ehMinhaTarefa, tarefasDoDia, useRepositorioTarefas } from '@/modules/tarefas'
import { useRepositorioEventos, type Evento } from '@/modules/agenda'
import { opcoesDoCampo } from '@/modules/planilha'
import { CartaoMeta } from './cartao-meta'
import { Checklist, montarChecklist } from './checklist'
import { OrganizarMetas } from './organizar-metas'

/** Tela Hoje (jornada 4.2): metas com a dívida, próximo bloco e checklist do dia. */
export function TelaHoje() {
  const hoje = hojeSP()
  const r = usePlanilha()
  const tarefas = useRepositorioTarefas()
  const eventos = useRepositorioEventos()
  const assinaturas = useAssinaturasPlanilha()
  const celular = useEhCelular()
  const registrarNovo = useRegistrar()
  const { novaMeta } = useEdicao()
  const [organizando, setOrganizando] = useState(false)

  const { dados, carregando } = useConsulta(
    async () => {
      const [dia, metas, listaTarefas, evs] = await Promise.all([
        lerDia(r, hoje),
        lerMetasDoDia(r, hoje, hoje),
        tarefas.listar(),
        eventos.eventos(hoje, hoje),
      ])
      return { dia, metas, tarefas: tarefasDoDia(listaTarefas, hoje, hoje), eventos: evs }
    },
    [hoje, 'hoje'],
    [...assinaturas, tarefas.assinar, eventos.assinar],
  )

  // espaço compartilhado: "Eu" mostra o que é meu; "Todos", a casa inteira (decisão 0013)
  const espacos = useEspacosOpcional()
  const [quem, setQuem] = useState<'eu' | 'todos'>('eu')
  const soEu = !!espacos?.compartilhado && quem === 'eu'
  const vistos = useMemo(() => {
    if (!dados || !soEu || !espacos) return dados
    const eu = espacos.eu
    return {
      ...dados,
      metas: dados.metas.filter((m) => !m.meta.pessoaId || m.meta.pessoaId === eu),
      tarefas: dados.tarefas.filter((t) => ehMinhaTarefa(t, eu)),
      dia: {
        ...dados.dia,
        entradas: dados.dia.entradas.filter((e) => !e.autorId || e.autorId === eu),
      },
    }
  }, [dados, soEu, espacos])

  const periodo = dados?.dia.periodo
  const minutos = minutosAgora()
  const momento = minutos < 12 * 60 ? 'manha' : minutos < 18 * 60 ? 'tarde' : 'noite'
  const saudacao = momento === 'manha' ? 'Bom dia' : momento === 'tarde' ? 'Boa tarde' : 'Boa noite'
  const dataTitulo = primeiraMaiuscula(formatarDia(hoje, "EEEE, d 'de' MMMM"))

  return (
    <div className="flex flex-col gap-6">
      {/* o céu muda com a hora: manhã pêssego, tarde azul, noite lavanda */}
      <header
        data-momento={momento}
        className="-mx-4 -mt-5 flex flex-wrap items-end gap-3 bg-linear-to-br from-(--ceu-1) to-(--ceu-2) px-4 pt-6 pb-5 text-ceu-texto md:mx-0 md:mt-0 md:rounded-2xl md:px-6 md:py-6"
        style={
          {
            '--ceu-1': `var(--ceu-${momento}-1)`,
            '--ceu-2': `var(--ceu-${momento}-2)`,
          } as React.CSSProperties
        }
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-[13px] opacity-70">{saudacao}</p>
          <h1 className="text-2xl leading-tight md:text-[28px]">{dataTitulo}</h1>
          <div className="flex h-6 items-center gap-2 text-[13px] text-texto-3">
            {periodo ? (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2"
              >
                <Badge variant="outline">{periodo.padrao ? 'Período padrão' : periodo.nome}</Badge>
                {!periodo.padrao && periodo.inicio && periodo.fim && (
                  <span className="tabular-nums">
                    dia {diferencaEmDias(periodo.inicio, hoje) + 1} de{' '}
                    {diferencaEmDias(periodo.inicio, periodo.fim) + 1}
                  </span>
                )}
                {espacos?.compartilhado && (
                  <ToggleGroup
                    type="single"
                    value={quem}
                    onValueChange={(v) => v && setQuem(v as 'eu' | 'todos')}
                    aria-label="Mostrar"
                    className="h-7 bg-cartao/60"
                  >
                    <ToggleGroupItem value="eu" className="h-6 px-2.5 text-[12px]">
                      Eu
                    </ToggleGroupItem>
                    <ToggleGroupItem value="todos" className="h-6 px-2.5 text-[12px]">
                      Todos
                    </ToggleGroupItem>
                  </ToggleGroup>
                )}
                {dados?.dia.folga && (
                  <Badge variant="atencao">
                    <PalmtreeIcon />
                    Folga
                  </Badge>
                )}
              </motion.span>
            ) : (
              <Skeleton className="h-5 w-40" />
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size={celular ? 'icon' : 'default'} asChild>
            <Link to="/virar" aria-label="Virar a ampulheta">
              <Ampulheta className="size-4" />
              {!celular && 'Virar a ampulheta'}
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/dia">
              <TableIcon />
              {celular ? 'Dia' : 'Abrir a planilha'}
            </Link>
          </Button>
          {!celular && (
            <Button onClick={() => registrarNovo({ dia: hoje })}>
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
            exit={{ opacity: 0, transition: { duration: DURACAO.saida } }}
          >
            <EsqueletoHoje />
          </motion.div>
        ) : (
          <motion.div
            key="conteudo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: SUAVE }}
            className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
          >
            {minutosAgora() >= 18 * 60 && <ConviteDaNoite />}
            <div className="flex min-w-0 flex-col gap-6">
              <section aria-labelledby="titulo-metas" className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1">
                  <h2 id="titulo-metas" className="text-[15px]">
                    Metas
                  </h2>
                  <div className="-mr-2 flex items-center">
                    {vistos!.metas.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className={cn('gap-1', organizando ? 'text-texto' : 'text-texto-3')}
                        aria-pressed={organizando}
                        onClick={() => setOrganizando((o) => !o)}
                      >
                        <ArrowUpDownIcon />
                        {organizando ? 'Pronto' : 'Organizar'}
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" className="gap-1 text-texto-3" asChild>
                      <Link to="/graficos" aria-label="Gráficos das metas">
                        <ChartColumnIcon />
                        Gráficos
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1 text-texto-3"
                      aria-label="Nova meta"
                      onClick={() => novaMeta(hoje)}
                    >
                      <PlusIcon />
                      Meta
                    </Button>
                  </div>
                </div>
                {vistos!.metas.length === 0 ? (
                  <p className="rounded-xl border border-linha bg-cartao p-4 text-sm text-texto-3">
                    {dados.dia.folga
                      ? 'Hoje é folga: as metas não valem.'
                      : 'Nenhuma meta vale hoje.'}
                  </p>
                ) : organizando ? (
                  <OrganizarMetas metas={vistos!.metas} />
                ) : (
                  <motion.div
                    variants={CASCATA}
                    initial="initial"
                    animate="animate"
                    className="grid gap-2 sm:grid-cols-2"
                  >
                    {vistos!.metas.map((m) => (
                      <CartaoMeta key={m.meta.id} meta={m} dia={hoje} />
                    ))}
                  </motion.div>
                )}
              </section>
              {celular && <ProximoBloco dia={vistos!.dia} />}
              <Checklist
                hoje={hoje}
                itens={montarChecklist({
                  tarefas: vistos!.tarefas,
                  entradas: vistos!.dia.entradas,
                  grupos: dados.dia.repetiveis,
                  campos: dados.dia.campos,
                  metas: vistos!.metas,
                  hoje,
                })}
              />
            </div>
            <aside className="flex flex-col gap-6">
              {!celular && <ProximoBloco dia={vistos!.dia} />}
              <AgendaDeHoje eventos={dados.eventos} />
            </aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ProximoBloco({ dia }: { dia: DadosDoDia }) {
  const agora = minutosAgora()
  const bloco = proximoBloco(dia.entradas, agora)
  const seguintes = blocosSeguintes(dia.entradas, agora)
  const grupo = bloco && dia.repetiveis.find((g) => g.id === bloco.grupoId)
  const campos = grupo
    ? grupo.campoIds.map((id) => dia.campos.get(id)).filter((c): c is Campo => !!c)
    : []
  return (
    <section aria-labelledby="titulo-proximo" className="flex flex-col gap-2">
      <h2 id="titulo-proximo" className="px-1 text-[15px]">
        Próximo bloco
      </h2>
      <AnimatePresence mode="popLayout" initial={false}>
        {bloco && grupo ? (
          <motion.div
            key={bloco.id}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: SUAVE }}
            exit={{ opacity: 0, y: -8, transition: { duration: DURACAO.saida } }}
            className="flex flex-col gap-3 rounded-xl border border-dashed border-linha-2 bg-cartao p-4"
            data-testid="proximo-bloco"
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  classeDaCor(grupo),
                  'grid size-10 shrink-0 place-items-center rounded-lg bg-grupo-fundo',
                )}
              >
                <IconeGrupo icone={grupo.icone} className="text-grupo-texto" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-[15px]">{grupo.nome}</p>
                <p className="numeros text-[13px] text-texto-3">
                  {textoHorario(bloco.inicio, bloco.fim) || 'Sem horário'}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {campos.flatMap((c) => {
                    const v = bloco.planejado[c.id]
                    if (c.config.tipo === 'selecao') {
                      const o = opcoesDoCampo(c.config).find((x) => x.id === v)
                      return o
                        ? [
                            <Chip key={c.id} cor={o.cor}>
                              {o.nome}
                            </Chip>,
                          ]
                        : []
                    }
                    if (c.config.tipo === 'texto' && typeof v === 'string')
                      return [
                        <span key={c.id} className="truncate text-[13px] text-texto-3">
                          {v}
                        </span>,
                      ]
                    return []
                  })}
                </div>
              </div>
            </div>
            <BotoesFecharBloco entrada={bloco} />
          </motion.div>
        ) : (
          <motion.p
            key="nada"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-xl border border-linha bg-cartao p-4 text-sm text-texto-3"
          >
            Nenhum bloco planejado em aberto hoje.
          </motion.p>
        )}
      </AnimatePresence>
      {seguintes.length > 0 && (
        <div className="flex flex-col gap-1 pt-1">
          <h3 className="px-1 text-[13px] text-texto-4">
            Depois, hoje <span className="numeros">({seguintes.length})</span>
          </h3>
          <ul
            aria-label="Blocos seguintes"
            className="flex flex-col overflow-hidden rounded-xl border border-linha bg-cartao"
          >
            <AnimatePresence initial={false}>
              {seguintes.map((e) => {
                const g = dia.repetiveis.find((x) => x.id === e.grupoId)
                if (!g) return null
                const detalhe = g.campoIds
                  .map((id) => dia.campos.get(id))
                  .flatMap((c) => {
                    const v = c && e.planejado[c.id]
                    if (!c || v == null) return []
                    if (c.config.tipo === 'selecao') {
                      const o = opcoesDoCampo(c.config).find((x) => x.id === v)
                      return o ? [o.nome] : []
                    }
                    return c.config.tipo === 'texto' && typeof v === 'string' ? [v] : []
                  })
                  .join(' · ')
                return (
                  <motion.li
                    key={e.id}
                    layout="position"
                    {...ITEM_DE_LISTA}
                    className={cn(
                      classeDaCor(g),
                      'flex min-h-11 items-center gap-2.5 border-b border-linha px-3 py-2 last:border-b-0',
                    )}
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-md bg-grupo-fundo">
                      <IconeGrupo icone={g.icone} className="size-3.5 text-grupo-texto" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm">{g.nome}</span>
                      {detalhe && (
                        <span className="truncate text-[12px] text-texto-4">{detalhe}</span>
                      )}
                    </span>
                    <span className="shrink-0 numeros text-[12px] text-texto-3">
                      {textoHorario(e.inicio, e.fim) || 'sem horário'}
                    </span>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        </div>
      )}
    </section>
  )
}

function AgendaDeHoje({ eventos }: { eventos: Evento[] }) {
  if (!eventos.length) return null
  return (
    <section aria-labelledby="titulo-agenda" className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <h2 id="titulo-agenda" className="text-[15px]">
          Compromissos
        </h2>
        <Link
          to="/agenda"
          className="flex items-center gap-1 text-[13px] text-texto-3 hover:text-texto"
        >
          Agenda <ArrowRightIcon className="size-3.5" />
        </Link>
      </div>
      <motion.ul
        variants={CASCATA}
        initial="initial"
        animate="animate"
        className="flex flex-col rounded-xl border border-linha bg-cartao"
      >
        {eventos.map((e) => (
          <motion.li
            key={e.id}
            variants={FILHO_DA_CASCATA}
            className="flex items-center gap-3 border-b border-linha px-4 py-3 last:border-b-0"
          >
            <CalendarClockIcon className="size-4 text-texto-4" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm">{e.titulo}</span>
              {e.local && <span className="truncate text-[13px] text-texto-3">{e.local}</span>}
            </div>
            <span className="numeros text-[13px] text-texto-3">
              {formatarHorario(e.inicio)}–{formatarHorario(e.fim)}
            </span>
          </motion.li>
        ))}
      </motion.ul>
    </section>
  )
}

function EsqueletoHoje() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]" aria-busy>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="mx-1 h-4 w-14" />
          <div className="grid gap-2 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div
                key={i}
                className="flex items-center gap-3.5 rounded-xl border border-linha bg-cartao p-3.5"
              >
                <Skeleton className="size-[46px] rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="mx-1 h-4 w-32" />
          <div className="rounded-xl border border-linha bg-cartao">
            {Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                className="flex h-14 items-center gap-3 border-b border-linha px-3.5 last:border-b-0"
              >
                <Skeleton className="size-[18px] rounded-[5px]" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="mx-1 h-4 w-28" />
        <div className="flex flex-col gap-3 rounded-xl border border-linha bg-cartao p-4">
          <div className="flex gap-3">
            <Skeleton className="size-10 rounded-lg" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
          <Skeleton className="h-8 w-56" />
        </div>
      </div>
    </div>
  )
}

/** À noite, o Hoje sugere a revisão (os lembretes de verdade vêm na fase 6). */
function ConviteDaNoite() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0, transition: SUAVE }}
      className="flex items-center gap-3 rounded-xl border border-linha bg-cartao p-4 lg:col-span-2"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-acao text-acao-texto">
        <Ampulheta className="size-5" virando />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[15px]">Fim do dia?</p>
        <p className="text-[13px] text-texto-3">Feche os blocos e veja o que passa para amanhã.</p>
      </div>
      <Button asChild className="shrink-0">
        <Link to="/virar">Virar</Link>
      </Button>
    </motion.div>
  )
}
