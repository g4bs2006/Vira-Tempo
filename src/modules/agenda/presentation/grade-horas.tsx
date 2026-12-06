import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { CheckIcon } from 'lucide-react'
import { Link } from 'react-router'
import {
  Button,
  Checkbox,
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
import { formatarHorario } from '@/shared/lib/horario'
import {
  BotoesFecharBloco,
  formatarQuantidade,
  type Cobertura,
  IconeGrupo,
  ValorExibido,
  textoHorario,
  useFecharBloco,
  type Campo,
  type DadosDoIntervalo,
  type Entrada,
  type Grupo,
} from '@/modules/planilha'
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
            className="flex flex-col items-center gap-0.5 border-l border-linha py-2 transition-colors hover:bg-hover"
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
                className="max-w-full truncate px-1 text-[10px] text-atencao tabular-nums"
              >
                {c.meta.nome} −{formatarQuantidade(c.campo, c.falta, c.meta.agregacao)}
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
  aoTocarVazio,
  aoAbrirEvento,
}: {
  dia: Dia
  itens: ItemDaGrade[]
  campos: Map<string, Campo>
  agora: number | null
  aoTocarVazio: (dia: Dia, minutos: number) => void
  aoAbrirEvento: (e: Evento) => void
}) {
  const posicoes = arrumarNaGrade(itens)
  return (
    <div
      className="relative cursor-cell border-l border-linha"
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
                className="flex size-full cursor-pointer flex-col overflow-hidden rounded-md border-l-[3px] border-opcao-azul bg-opcao-azul/12 px-1.5 py-1 text-left transition-colors hover:bg-opcao-azul/18"
              >
                <span className="truncate text-[12px] leading-tight text-texto">
                  {item.evento.titulo}
                </span>
                <span className="truncate numeros text-[10px] text-texto-3">
                  {formatarHorario(item.evento.inicio)}–{formatarHorario(item.evento.fim)}
                </span>
              </button>
            ) : (
              <BlocoNaGrade entrada={item.entrada} grupo={item.grupo} campos={campos} />
            )}
          </motion.div>
        )
      })}
      {agora != null && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-risco"
          style={{ top: (agora / 60) * HORA }}
        >
          <span className="absolute -top-[5px] -left-[5px] size-2 rounded-full bg-risco" />
        </span>
      )}
    </div>
  )
}

/** Bloco na agenda: planejado com contorno, realizado preenchido. Tocar mostra as ações. */
function BlocoNaGrade({
  entrada: e,
  grupo,
  campos,
}: {
  entrada: Entrada
  grupo: Grupo
  campos: Map<string, Campo>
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
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-tipo="bloco"
          data-estado={e.estado}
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
          className={cn(
            'flex size-full cursor-pointer flex-col overflow-hidden rounded-md px-1.5 py-1 text-left transition-colors',
            e.estado === 'planejada' &&
              'border border-dashed border-texto-4 bg-cartao hover:bg-hover',
            e.estado === 'realizada' && 'border border-linha-2 bg-selecao hover:bg-linha-2',
            e.estado === 'naofeita' && 'border border-dashed border-linha-2 opacity-50',
          )}
        >
          <span
            className={cn(
              'flex items-center gap-1 truncate text-[12px] leading-tight',
              e.estado === 'naofeita' && 'line-through',
            )}
          >
            {e.estado === 'realizada' ? (
              <CheckIcon className="size-3 shrink-0" strokeWidth={2.5} />
            ) : (
              <IconeGrupo icone={grupo.icone} className="size-3" />
            )}
            <span className="truncate">{opcao?.nome ?? grupo.nome}</span>
          </span>
          <span className="truncate numeros text-[10px] text-texto-3">
            {textoHorario(e.inicio, e.fim)}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72" align="start">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <IconeGrupo icone={grupo.icone} className="text-texto-2" />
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
          {e.estado === 'planejada' && <BotoesFecharBloco entrada={e} />}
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
