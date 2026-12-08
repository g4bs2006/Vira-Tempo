import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { EllipsisIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  AnelProgresso,
  Button,
  Checkbox,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ITEM_DE_LISTA,
} from '@/shared/design-system'
import { cn } from '@/shared/lib/cn'
import { diferencaEmDias, nomeRelativoDoDia, type Dia } from '@/shared/lib/datas'
import {
  formatarQuantidade,
  formatarValor,
  IconeGrupo,
  textoHorario,
  useFecharBloco,
  useCronometro,
  type Campo,
  type Entrada,
  type Grupo,
  type MetaDoDia,
} from '@/modules/planilha'
import { alternarFeita, useRepositorioTarefas, type Tarefa } from '@/modules/tarefas'

export type ItemChecklist =
  | { tipo: 'tarefa'; id: string; feito: boolean; ordem: number; tarefa: Tarefa }
  | {
      tipo: 'bloco'
      id: string
      feito: boolean
      ordem: number
      entrada: Entrada
      grupo: Grupo
      campos: Campo[]
    }
  | { tipo: 'meta'; id: string; feito: boolean; ordem: number; meta: MetaDoDia }

/** O checklist do dia não é um dado: junta tarefas, blocos planejados e metas. */
export function montarChecklist(e: {
  tarefas: Tarefa[]
  entradas: Entrada[]
  grupos: Grupo[]
  campos: Map<string, Campo>
  metas: MetaDoDia[]
  hoje: Dia
}): ItemChecklist[] {
  const itens: ItemChecklist[] = []
  for (const t of e.tarefas) {
    const atrasada = t.prazo != null && t.prazo < e.hoje
    itens.push({
      tipo: 'tarefa',
      id: t.id,
      feito: !!t.feitaEm,
      ordem: atrasada ? -1 : 1500,
      tarefa: t,
    })
  }
  for (const en of e.entradas) {
    const foiPlanejada = en.estado !== 'realizada' || Object.keys(en.planejado).length > 0
    const grupo = e.grupos.find((g) => g.id === en.grupoId)
    if (!foiPlanejada || !grupo || grupo.tipo !== 'repetivel') continue
    const campos = grupo.campoIds.map((id) => e.campos.get(id)).filter((c): c is Campo => !!c)
    itens.push({
      tipo: 'bloco',
      id: en.id,
      feito: en.estado !== 'planejada',
      ordem: en.inicio ?? 1440,
      entrada: en,
      grupo,
      campos,
    })
  }
  // limite (no máximo) não é tarefa a cumprir: fica só no cartão da meta
  for (const m of e.metas.filter((x) => x.meta.sentido !== 'maximo'))
    itens.push({ tipo: 'meta', id: m.meta.id, feito: m.atingida, ordem: 2000, meta: m })
  return itens.sort((a, b) => Number(a.feito) - Number(b.feito) || a.ordem - b.ordem)
}

export function Checklist({ itens, hoje }: { itens: ItemChecklist[]; hoje: Dia }) {
  const feitos = itens.filter((i) => i.feito).length
  return (
    <section aria-labelledby="titulo-checklist" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 id="titulo-checklist" className="text-[15px]">
          Checklist do dia
        </h2>
        <span className="numeros text-[13px] text-texto-4">
          {feitos} de {itens.length}
        </span>
      </div>
      <ul className="flex flex-col overflow-hidden rounded-xl border border-linha bg-cartao">
        <AnimatePresence initial={false}>
          {itens.map((item) => (
            <motion.li
              key={item.tipo + item.id}
              layout="position"
              {...ITEM_DE_LISTA}
              className="border-b border-linha last:border-b-0"
            >
              {item.tipo === 'tarefa' && <LinhaTarefa tarefa={item.tarefa} hoje={hoje} />}
              {item.tipo === 'bloco' && <LinhaBloco item={item} />}
              {item.tipo === 'meta' && <LinhaMeta meta={item.meta} />}
            </motion.li>
          ))}
        </AnimatePresence>
        {itens.length === 0 && <li className="p-4 text-sm text-texto-3">Nada para hoje.</li>}
      </ul>
    </section>
  )
}

function Linha({
  marcador,
  children,
  fim,
  feito,
}: {
  marcador: React.ReactNode
  children: React.ReactNode
  fim?: React.ReactNode
  feito: boolean
}) {
  return (
    <div
      className={cn(
        'flex min-h-14 items-center gap-3 px-3.5 py-2 transition-colors duration-200',
        feito && 'bg-painel/50',
      )}
    >
      <span className="grid size-6 shrink-0 place-items-center">{marcador}</span>
      <div className="relative flex min-w-0 flex-1 flex-col">{children}</div>
      {fim}
    </div>
  )
}

function Titulo({ feito, children }: { feito: boolean; children: React.ReactNode }) {
  return (
    <span className="relative w-fit max-w-full truncate text-[15px]">
      <span className={cn('transition-colors duration-200', feito ? 'text-texto-4' : 'text-texto')}>
        {children}
      </span>
      <motion.span
        aria-hidden
        className="absolute top-1/2 left-0 h-px bg-texto-4"
        initial={false}
        animate={{ width: feito ? '100%' : '0%' }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
      />
    </span>
  )
}

function LinhaTarefa({ tarefa, hoje }: { tarefa: Tarefa; hoje: Dia }) {
  const r = useRepositorioTarefas()
  const [local, setLocal] = useState<boolean | null>(null)
  const feito = local ?? !!tarefa.feitaEm
  const atrasada = !tarefa.feitaEm && tarefa.prazo != null && tarefa.prazo < hoje
  const subFeitos = tarefa.subitens.filter((s) => s.feito).length
  return (
    <Linha
      feito={feito}
      marcador={
        <Checkbox
          aria-label={`Concluir ${tarefa.titulo}`}
          checked={feito}
          onCheckedChange={() => {
            setLocal(!feito)
            setTimeout(() => {
              void alternarFeita(r, tarefa, hoje).then(() => setLocal(null))
              if (!feito)
                toast('Tarefa concluída', {
                  action: { label: 'Desfazer', onClick: () => void r.salvar(tarefa) },
                })
            }, 320)
          }}
        />
      }
    >
      <Titulo feito={feito}>{tarefa.titulo}</Titulo>
      <span className="flex gap-2 text-[13px] text-texto-3">
        <span>Tarefa</span>
        {atrasada && tarefa.prazo && (
          <span className="text-risco">
            atrasada ·{' '}
            {diferencaEmDias(tarefa.prazo, hoje) === 1
              ? 'era para ontem'
              : `era para ${nomeRelativoDoDia(tarefa.prazo, hoje).toLowerCase()}`}
          </span>
        )}
        {tarefa.subitens.length > 0 && (
          <span className="numeros">
            {subFeitos}/{tarefa.subitens.length}
          </span>
        )}
      </span>
    </Linha>
  )
}

function LinhaBloco({ item }: { item: Extract<ItemChecklist, { tipo: 'bloco' }> }) {
  const { feito, ajustar, naoFiz, reabrir } = useFecharBloco()
  const { comecar } = useCronometro()
  const [local, setLocal] = useState<boolean | null>(null)
  const pendente = useRef<ReturnType<typeof setTimeout>>(undefined)
  const e = item.entrada
  // quando o estado de verdade chega, a marca local sai
  const [estadoVisto, setEstadoVisto] = useState(e.estado)
  if (estadoVisto !== e.estado) {
    setEstadoVisto(e.estado)
    setLocal(null)
  }
  const marcado = local ?? e.estado !== 'planejada'
  const valores = e.estado === 'realizada' ? e.realizado : e.planejado
  const detalhes = item.campos
    .filter((c) => c.config.tipo !== 'texto')
    .map((c) => formatarValor(c, valores[c.id]))
    .filter(Boolean)
    .slice(0, 2)
  return (
    <Linha
      feito={marcado}
      marcador={
        <Checkbox
          aria-label={`Feito: ${item.grupo.nome} ${textoHorario(e.inicio, e.fim)}`}
          checked={marcado}
          onCheckedChange={() => {
            if (marcado) {
              setLocal(false)
              // ainda não tinha virado feito: só cancela
              if (pendente.current) {
                clearTimeout(pendente.current)
                pendente.current = undefined
                return
              }
              // desmarcar um bloco feito reabre (volta a ser planejado)
              reabrir(e)
              return
            }
            setLocal(true)
            pendente.current = setTimeout(() => {
              pendente.current = undefined
              feito(e)
            }, 320)
          }}
        />
      }
      fim={
        e.estado === 'planejada' ? (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Mais ações do bloco"
                className="-mr-2 text-texto-4"
              >
                <EllipsisIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="flex w-44 flex-col gap-0.5 p-1">
              <Button
                variant="ghost"
                className="justify-start"
                onClick={() => comecar({ entrada: e })}
              >
                Começar
              </Button>
              <Button variant="ghost" className="justify-start" onClick={() => ajustar(e)}>
                Ajustar
              </Button>
              <Button variant="ghost" className="justify-start" onClick={() => naoFiz(e)}>
                Não fiz
              </Button>
            </PopoverContent>
          </Popover>
        ) : null
      }
    >
      <Titulo feito={marcado}>
        <span className={cn(e.estado === 'naofeita' && 'line-through')}>
          {item.grupo.nome}
          {detalhes.length > 0 && <span className="text-texto-3"> · {detalhes.join(' · ')}</span>}
        </span>
      </Titulo>
      <span className="flex items-center gap-1.5 text-[13px] text-texto-3">
        <IconeGrupo icone={item.grupo.icone} className="size-3.5" />
        <span className="numeros">{textoHorario(e.inicio, e.fim) || 'Sem horário'}</span>
        {e.estado === 'naofeita' && <span>· não feito</span>}
      </span>
    </Linha>
  )
}

function LinhaMeta({ meta: m }: { meta: MetaDoDia }) {
  const fmt = (n: number) => formatarQuantidade(m.campo, n, m.meta.agregacao)
  return (
    <Linha
      feito={m.atingida}
      marcador={
        <AnelProgresso
          valor={m.fracao}
          tamanho={20}
          espessura={2.5}
          tom={m.atingida ? 'ok' : 'neutro'}
        />
      }
    >
      <Titulo feito={m.atingida}>
        {m.meta.nome}{' '}
        <span className="text-texto-3 tabular-nums">{fmt(m.ocorrencia.metaDoDia)}</span>
      </Titulo>
      <span className="text-[13px] text-texto-3">
        Meta{m.meta.frequencia === 'semana' ? ' da semana' : ''} ·{' '}
        <span className="tabular-nums">{fmt(m.ocorrencia.feito)}</span> feito
      </span>
    </Linha>
  )
}
