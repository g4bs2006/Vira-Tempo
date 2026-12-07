import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { CheckIcon, CircleDashedIcon, Clock3Icon, XIcon } from 'lucide-react'
import { Link } from 'react-router'
import {
  Button,
  Checkbox,
  PontoDeCor,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Separator,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import {
  diaDaSemana,
  formatarDia,
  minutosAgora,
  NOMES_DIAS_CURTOS,
  type Dia,
} from '@/shared/lib/datas'
import type { CorOpcao } from '@/shared/lib/cores'
import { formatarDuracao } from '@/shared/lib/duracao'
import { formatarHorario } from '@/shared/lib/horario'
import {
  BotoesFecharBloco,
  formatarQuantidade,
  type Cobertura,
  classeDaCor,
  IconeGrupo,
  LadrilhoGrupo,
  ValorExibido,
  textoHorario,
  useFecharBloco,
  type Campo,
  type DadosDoIntervalo,
  type Entrada,
  type Grupo,
} from '@/modules/planilha'
import { Avatar, useEspacosOpcional } from '@/modules/espacos'
import { alternarFeita, useRepositorioTarefas, type Tarefa } from '@/modules/tarefas'
import { arrumarNaGrade } from '../domain/grade'
import { alvoNoPonto, HORA, useArraste, useArrastavel } from './arraste'
import type { Evento } from '../domain/evento'

export interface DadosDaAgenda {
  eventos: Evento[]
  planilha: DadosDoIntervalo
  tarefas: Tarefa[]
}

type ItemDaGrade =
  | { tipo: 'evento'; id: string; inicio: number; fim: number; evento: Evento }
  | { tipo: 'bloco'; id: string; inicio: number; fim: number; entrada: Entrada; grupo: Grupo }

function itensDoDia(dia: Dia, d: DadosDaAgenda): ItemDaGrade[] {
  const itens: ItemDaGrade[] = d.eventos
    .filter((e) => e.dia === dia)
    .map((evento) => ({
      tipo: 'evento',
      id: evento.id,
      inicio: evento.inicio,
      fim: evento.fim,
      evento,
    }))
  for (const e of d.planilha.entradas) {
    if (e.dia !== dia || e.inicio == null) continue
    const grupo = d.planilha.grupos.find((g) => g.id === e.grupoId)
    if (!grupo || grupo.tipo !== 'repetivel') continue
    itens.push({
      tipo: 'bloco',
      id: e.id,
      inicio: e.inicio,
      fim: Math.max(e.fim ?? e.inicio + 30, e.inicio + 15),
      entrada: e,
      grupo,
    })
  }
  return itens
}

/** Tarefas na faixa de dia inteiro: as do dia e, hoje, as atrasadas. */
function tarefasDoDia(dia: Dia, hoje: Dia, tarefas: Tarefa[]) {
  return tarefas.filter(
    (t) =>
      !t.excluida && t.prazo && (t.prazo === dia || (dia === hoje && !t.feitaEm && t.prazo < hoje)),
  )
}

/** Grade de horas para 1, 3, 4 ou 7 dias: eventos, blocos e a faixa de tarefas. */
export function GradeDeHoras({
  dias,
  dados,
  hoje,
  aoTocarVazio,
  aoAbrirEvento,
  cobertura,
}: {
  dias: Dia[]
  dados: DadosDaAgenda
  hoje: Dia
  aoTocarVazio: (dia: Dia, minutos: number) => void
  aoAbrirEvento: (e: Evento) => void
  /** Metas que os blocos não cobrem, por dia ("Estudar −2h"). */
  cobertura?: Map<Dia, Cobertura[]>
}) {
  const rolagem = useRef<HTMLDivElement>(null)
  const agora = useAgoraEmMinutos()
  const chave = dias.join()
  useEffect(() => {
    const alvo = dias.includes(hoje) ? Math.max(0, minutosAgora() - 90) : 7 * 60
    rolagem.current?.scrollTo({ top: (alvo / 60) * HORA })
    // só quando muda o intervalo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])
  const colunas = { gridTemplateColumns: `48px repeat(${dias.length}, minmax(0, 1fr))` }
  const semHorario = (dia: Dia) =>
    dados.planilha.entradas.filter(
      (e) =>
        e.dia === dia &&
        e.inicio == null &&
        dados.planilha.grupos.find((g) => g.id === e.grupoId)?.tipo === 'repetivel',
    ).length

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-linha bg-cartao">
      {/* cabeçalho dos dias + faixa de dia inteiro */}
      <div className="grid border-b border-linha" style={colunas}>
        <div />
        {dias.map((d) => (
          <Link
            key={d}
            to={`/dia/${d}`}
            aria-label={`Abrir ${formatarDia(d, "EEEE, d 'de' MMMM")}`}
            className={cn(
              'flex flex-col items-center gap-0.5 border-l border-linha py-2 transition-colors hover:bg-hover',
              d === hoje && 'bg-acao-suave/40',
            )}
          >
            <span className="text-[12px] text-texto-4 capitalize">
              {NOMES_DIAS_CURTOS[diaDaSemana(d)]}
            </span>
            <span
              className={cn(
                'grid size-7 place-items-center rounded-full numeros text-sm',
                d === hoje ? 'bg-acao text-acao-texto' : 'text-texto-2',
              )}
            >
              {formatarDia(d, 'd')}
            </span>
            {(cobertura?.get(d) ?? []).map((c) => (
              <span
                key={c.meta.id}
                data-cobertura={c.meta.nome}
                title={`${c.meta.nome}: meta ${formatarQuantidade(c.campo, c.pedido, c.meta.agregacao)}, planejado ${formatarQuantidade(c.campo, c.planejado + c.feito, c.meta.agregacao)}`}
                className={cn(
                  classeDaCor(c.grupo),
                  'mx-1 max-w-[calc(100%-8px)] truncate rounded-sm bg-grupo-fundo px-1.5 py-px text-[10px] text-grupo-texto tabular-nums',
                )}
              >
                faltam {formatarQuantidade(c.campo, c.falta, c.meta.agregacao)} {c.meta.nome}
              </span>
            ))}
          </Link>
        ))}
        <div className="flex items-start justify-end px-1.5 pt-1.5 text-[10px] text-texto-4">
          dia todo
        </div>
        {dias.map((d) => {
          const ts = tarefasDoDia(d, hoje, dados.tarefas)
          const n = semHorario(d)
          return (
            <div
              key={d}
              className="flex min-h-9 min-w-0 flex-col gap-0.5 border-l border-linha p-1"
              data-faixa={d}
            >
              {ts.map((t) => (
                <TarefaNaFaixa key={t.id} tarefa={t} hoje={hoje} />
              ))}
              {n > 0 && (
                <Link
                  to={`/dia/${d}`}
                  className="truncate px-1 text-[11px] text-texto-4 hover:text-texto"
                >
                  {n} sem horário
                </Link>
              )}
            </div>
          )
        })}
      </div>

      {/* horas */}
      <div ref={rolagem} className="relative min-h-0 flex-1 barra-rolagem-fina overflow-y-auto">
        <div className="relative grid" style={{ ...colunas, height: 24 * HORA }}>
          <div className="relative">
            {Array.from({ length: 23 }, (_, h) => (
              <span
                key={h}
                className="absolute right-1.5 -translate-y-1/2 numeros text-[10px] text-texto-4"
                style={{ top: (h + 1) * HORA }}
              >
                {String(h + 1).padStart(2, '0')}:00
              </span>
            ))}
          </div>
          {dias.map((d) => (
            <ColunaDoDia
              key={d}
              dia={d}
              itens={itensDoDia(d, dados)}
              campos={dados.planilha.campos}
              agora={d === hoje ? agora : null}
              passado={d < hoje}
              aoTocarVazio={aoTocarVazio}
              aoAbrirEvento={aoAbrirEvento}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function useAgoraEmMinutos() {
  const [agora, setAgora] = useState(() => minutosAgora())
  useEffect(() => {
    const t = setInterval(() => setAgora(minutosAgora()), 60_000)
    return () => clearInterval(t)
  }, [])
  return agora
}

function ColunaDoDia({
  dia,
  itens,
  campos,
  agora,
  passado,
  aoTocarVazio,
  aoAbrirEvento,
}: {
  dia: Dia
  itens: ItemDaGrade[]
  campos: Map<string, Campo>
  agora: number | null
  passado: boolean
  aoTocarVazio: (dia: Dia, minutos: number) => void
  aoAbrirEvento: (e: Evento) => void
}) {
  const posicoes = arrumarNaGrade(itens)
  return (
    <div
      className={cn(
        'relative cursor-cell border-l border-linha',
        agora != null && 'bg-acao-suave/25',
      )}
      data-dia={dia}
      data-coluna-dia={dia}
      onClick={(ev) => {
        if (ev.target !== ev.currentTarget) return
        const y = ev.nativeEvent.offsetY
        aoTocarVazio(dia, Math.min(23 * 60 + 45, Math.floor(((y / HORA) * 60) / 15) * 15))
      }}
    >
      {Array.from({ length: 23 }, (_, h) => (
        <span
          key={h}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 border-t border-linha"
          style={{ top: (h + 1) * HORA }}
        />
      ))}
      {itens.map((item, i) => {
        const p = posicoes.get(item.id) ?? { coluna: 0, colunas: 1 }
        const estilo = {
          top: (item.inicio / 60) * HORA + 1,
          height: Math.max(((item.fim - item.inicio) / 60) * HORA - 2, 20),
          left: `calc(${(p.coluna / p.colunas) * 100}% + 2px)`,
          width: `calc(${100 / p.colunas}% - 4px)`,
        }
        return (
          <motion.div
            key={item.id}
            className="absolute"
            style={estilo}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{
              opacity: 1,
              scale: 1,
              transition: { delay: Math.min(i * 0.02, 0.2), duration: 0.25 },
            }}
          >
            {item.tipo === 'evento' ? (
              <button
                type="button"
                onClick={() => aoAbrirEvento(item.evento)}
                data-tipo="evento"
                className="flex size-full cursor-pointer flex-col overflow-hidden rounded-md border border-linha-2 bg-[repeating-linear-gradient(135deg,var(--cartao)_0_6px,var(--selecao)_6px_12px)] px-1.5 py-1 text-left transition-colors hover:border-texto-4"
              >
                <span className="truncate text-[12px] leading-tight font-medium text-texto">
                  {item.evento.titulo}
                </span>
                <span className="truncate numeros text-[10px] text-texto-3">
                  {formatarHorario(item.evento.inicio)}–{formatarHorario(item.evento.fim)}
                </span>
              </button>
            ) : (
              <BlocoNaGrade
                entrada={item.entrada}
                grupo={item.grupo}
                campos={campos}
                agora={agora}
                passado={passado}
                altura={estilo.height}
              />
            )}
          </motion.div>
        )
      })}
      {agora != null && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-acao"
          style={{ top: (agora / 60) * HORA }}
        >
          <span className="absolute -top-[5px] -left-[5px] size-2 rounded-full bg-acao" />
        </span>
      )}
    </div>
  )
}

/** Faixa da esquerda na cor da opção (Push 1, Cálculo): o fundo diz o grupo, a faixa diz qual. */
const FAIXA_DA_OPCAO: Record<CorOpcao, string> = {
  azul: 'before:bg-opcao-azul',
  verde: 'before:bg-opcao-verde',
  amarelo: 'before:bg-opcao-amarelo',
  roxo: 'before:bg-opcao-roxo',
  rosa: 'before:bg-opcao-rosa',
  laranja: 'before:bg-opcao-laranja',
  menta: 'before:bg-opcao-menta',
  cinza: 'before:bg-opcao-cinza',
}

type Visual = 'feito' | 'parcial' | 'nao' | 'agora' | 'aberto' | 'planejado'

/** O que o bloco tem a dizer: estado, quanto e o que falta. */
function lerBloco(
  e: Entrada,
  campoTempo: Campo | undefined,
  agora: number | null,
  passado: boolean,
) {
  const planejado =
    (campoTempo && typeof e.planejado[campoTempo.id] === 'number'
      ? (e.planejado[campoTempo.id] as number)
      : null) ?? (e.inicio != null && e.fim != null ? e.fim - e.inicio : null)
  const feito =
    campoTempo && typeof e.realizado[campoTempo.id] === 'number'
      ? (e.realizado[campoTempo.id] as number)
      : null
  let visual: Visual = 'planejado'
  let detalhe: string
  let fracao = 0
  if (e.estado === 'realizada') {
    if (feito != null && planejado && feito < planejado * 0.95) {
      visual = 'parcial'
      fracao = feito / planejado
      detalhe = `${formatarDuracao(feito)} de ${formatarDuracao(planejado)}`
    } else {
      visual = 'feito'
      detalhe = feito != null ? `${formatarDuracao(feito)} feito` : 'feito'
    }
  } else if (e.estado === 'naofeita') {
    visual = 'nao'
    detalhe = 'não fiz'
  } else if (
    agora != null &&
    e.inicio != null &&
    e.fim != null &&
    agora >= e.inicio &&
    agora < e.fim
  ) {
    visual = 'agora'
    fracao = (agora - e.inicio) / (e.fim - e.inicio)
    detalhe = `agora · faltam ${formatarDuracao(e.fim - agora)}`
  } else if (passado || (agora != null && e.fim != null && e.fim <= agora)) {
    visual = 'aberto'
    detalhe = 'passou · fechar?'
  } else {
    detalhe = planejado ? `planejado ${formatarDuracao(planejado)}` : 'planejado'
  }
  return { visual, detalhe, fracao }
}

/** Bloco na agenda, na cor do grupo. Tocar mostra as ações. */
function BlocoNaGrade({
  entrada: e,
  grupo,
  campos,
  agora,
  passado,
  altura,
}: {
  entrada: Entrada
  grupo: Grupo
  campos: Map<string, Campo>
  agora: number | null
  passado: boolean
  altura: number
}) {
  const { editar } = useFecharBloco()
  const [aberto, setAberto] = useState(false)
  const arraste = useArraste()
  const agarre = useRef(0)
  const { desloc, eventos, acabouDeArrastar } = useArrastavel((x, y) => {
    // o ponto agarrado continua no mesmo lugar do bloco
    const alvo = alvoNoPonto(x, y - agarre.current)
    if (alvo && arraste) arraste.mover(e.id, alvo.dia, alvo.minutos)
  })
  const valores = e.estado === 'realizada' ? e.realizado : e.planejado
  const lista = grupo.campoIds.map((id) => campos.get(id)).filter((c): c is Campo => !!c)
  const destaque = lista.find((c) => c.config.tipo === 'selecao')
  const opcao =
    destaque && destaque.config.tipo === 'selecao'
      ? destaque.config.opcoes.find((o) => o.id === valores[destaque.id])
      : undefined
  const campoTempo = lista.find((c) => c.config.tipo === 'duracao')
  // espaço compartilhado: as iniciais de quem é o bloco (decisão 0013)
  const espacos = useEspacosOpcional()
  const autor = espacos?.compartilhado ? espacos.membroDe(e.autorId) : undefined
  // o que diferencia um bloco do outro do mesmo grupo: a opção (Push 1, Cálculo) e a nota
  const campoTexto = lista.find((c) => c.config.tipo === 'texto')
  const nota =
    campoTexto && typeof valores[campoTexto.id] === 'string'
      ? (valores[campoTexto.id] as string).trim()
      : ''
  const { visual, detalhe, fracao } = lerBloco(e, campoTempo, agora, passado)
  const IconeDoEstado =
    visual === 'feito' || visual === 'parcial'
      ? CheckIcon
      : visual === 'nao'
        ? XIcon
        : visual === 'agora'
          ? Clock3Icon
          : visual === 'aberto'
            ? CircleDashedIcon
            : null
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-tipo="bloco"
          data-estado={e.estado}
          data-visual={visual}
          {...(arraste ? eventos : {})}
          onPointerDownCapture={(ev) => {
            agarre.current = ev.clientY - ev.currentTarget.getBoundingClientRect().top
          }}
          onClick={(ev) => {
            if (acabouDeArrastar.current) ev.preventDefault()
          }}
          style={
            desloc
              ? {
                  transform: `translate(${desloc.x}px, ${desloc.y}px)`,
                  zIndex: 30,
                  boxShadow: '0 10px 24px -8px rgb(0 0 0 / 0.35)',
                  cursor: 'grabbing',
                }
              : undefined
          }
          aria-label={`${grupo.nome} ${textoHorario(e.inicio, e.fim)}`}
          title={`${grupo.nome}${opcao ? ` · ${opcao.nome}` : ''} · ${detalhe} · ${textoHorario(e.inicio, e.fim)}`}
          className={cn(
            classeDaCor(grupo),
            'relative isolate flex size-full cursor-pointer flex-col overflow-hidden rounded-md py-1 pr-1.5 pl-2.5 text-left text-grupo-texto transition-[filter,transform] hover:brightness-[0.98] active:scale-[0.99]',
            // a faixa na cor do grupo, à esquerda
            "before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-grupo-marca before:content-['']",
            opcao && 'before:w-1',
            opcao && FAIXA_DA_OPCAO[opcao.cor],
            (visual === 'feito' || visual === 'parcial' || visual === 'agora') && 'bg-grupo-fundo',
            (visual === 'planejado' || visual === 'aberto') &&
              'border border-dashed border-grupo-marca bg-[color-mix(in_srgb,var(--g-fundo)_45%,var(--cartao))]',
            (visual === 'planejado' || visual === 'aberto') && !opcao && 'before:hidden',
            visual === 'aberto' && 'border-texto-4',
            visual === 'nao' &&
              'bg-[color-mix(in_srgb,var(--g-fundo)_30%,var(--cartao))] text-texto-4 before:bg-linha-2',
            visual === 'agora' && 'shadow-[0_0_0_2px_var(--acao),0_6px_16px_-8px_var(--acao)]',
          )}
        >
          {visual === 'agora' && (
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 -z-10 bg-[color-mix(in_srgb,var(--g-marca)_32%,transparent)]"
              style={{ height: `${Math.round(fracao * 100)}%` }}
            />
          )}
          <span className="flex min-w-0 items-center gap-1 text-[12px] leading-tight font-medium">
            <IconeGrupo icone={grupo.icone} className="size-3 text-current" />
            {opcao && <PontoDeCor cor={opcao.cor} className="size-2" />}
            <span className={cn('truncate', visual === 'nao' && 'line-through')}>
              {opcao?.nome ?? grupo.nome}
            </span>
            {autor && <Avatar membro={autor} tamanho="p" className="ml-auto" />}
            {IconeDoEstado && (
              <IconeDoEstado
                aria-hidden
                strokeWidth={2.5}
                className={cn('ml-auto size-3 shrink-0', visual === 'aberto' && 'text-texto-3')}
              />
            )}
          </span>
          {altura >= 36 && (
            <span
              className={cn(
                'truncate text-[11px] leading-snug',
                visual === 'aberto' ? 'text-texto-3' : 'opacity-85',
              )}
            >
              {detalhe}
            </span>
          )}
          {visual === 'parcial' && altura >= 46 && (
            <span
              aria-hidden
              className="mt-0.5 h-1 shrink-0 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--g-marca)_25%,transparent)]"
            >
              <span
                className="block h-full bg-grupo-marca"
                style={{ width: `${Math.round(fracao * 100)}%` }}
              />
            </span>
          )}
          {nota && altura >= 48 && (
            <span className="truncate text-[11px] leading-snug opacity-75">{nota}</span>
          )}
          {altura >= 76 && (
            <span className="mt-auto flex min-w-0 items-center gap-1 pt-0.5">
              {opcao && <span className="truncate text-[10px] opacity-70">{grupo.nome}</span>}
              <span className="ml-auto shrink-0 numeros text-[10px] opacity-70">
                {textoHorario(e.inicio, e.fim)}
              </span>
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72" align="start">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <LadrilhoGrupo grupo={grupo} tamanho="p" />
            <span className="text-[15px]">{grupo.nome}</span>
            <span className="ml-auto numeros text-[12px] text-texto-3">
              {textoHorario(e.inicio, e.fim)}
            </span>
          </div>
          <dl className="flex flex-col gap-1">
            {lista.map((c) => (
              <div key={c.id} className="flex items-center gap-2 text-[13px]">
                <dt className="w-20 shrink-0 truncate text-texto-4">{c.nome}</dt>
                <dd className="min-w-0 flex-1">
                  <ValorExibido
                    campo={c}
                    valor={valores[c.id]}
                    apagado={e.estado !== 'realizada'}
                  />
                </dd>
              </div>
            ))}
          </dl>
          <BotoesFecharBloco entrada={e} />
          <Separator />
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAberto(false)
                editar(e)
              }}
            >
              Editar
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to={`/dia/${e.dia}`}>Abrir o dia</Link>
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function TarefaNaFaixa({ tarefa, hoje }: { tarefa: Tarefa; hoje: Dia }): ReactNode {
  const r = useRepositorioTarefas()
  const atrasada = !tarefa.feitaEm && tarefa.prazo != null && tarefa.prazo < hoje
  return (
    <label
      className={cn(
        'flex min-w-0 cursor-pointer items-center gap-1.5 rounded-sm px-1 py-0.5 text-[11px] transition-colors hover:bg-hover',
        tarefa.feitaEm ? 'text-texto-4 line-through' : atrasada ? 'text-risco' : 'text-texto-2',
      )}
    >
      <Checkbox
        checked={!!tarefa.feitaEm}
        onCheckedChange={() => void alternarFeita(r, tarefa, hoje)}
        aria-label={`Concluir ${tarefa.titulo}`}
        className="size-3.5 rounded-[4px] before:-inset-2"
      />
      <span className="truncate">{tarefa.titulo}</span>
    </label>
  )
}
