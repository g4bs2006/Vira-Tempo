import type { Dia } from '@/shared/lib/datas'

export interface Subitem {
  id: string
  titulo: string
  feito: boolean
}

/** Algo a fazer, com prazo. Persegue: passa para o dia seguinte até ser feita. */
export interface Tarefa {
  id: string
  espacoId: string
  titulo: string
  prazo: Dia | null
  feitaEm: Dia | null
  subitens: Subitem[]
  excluida: boolean
  criadaEm: number
  /** Quem cuida (espaço compartilhado, decisão 0013). Sem responsável: qualquer um. */
  responsavelId?: string | null
}

/** É minha? Sem responsável, é de todos (aparece no "Eu"). */
export function ehMinhaTarefa(t: Pick<Tarefa, 'responsavelId'>, eu: string): boolean {
  return !t.responsavelId || t.responsavelId === eu
}

export interface TarefasAgrupadas {
  atrasadas: Tarefa[]
  hoje: Tarefa[]
  proximas: Tarefa[]
  semData: Tarefa[]
  feitas: Tarefa[]
}

const porPrazo = (a: Tarefa, b: Tarefa) =>
  (a.prazo ?? '9999') < (b.prazo ?? '9999')
    ? -1
    : (a.prazo ?? '9999') > (b.prazo ?? '9999')
      ? 1
      : a.criadaEm - b.criadaEm

/** Atrasadas no topo, depois as de hoje, as próximas, sem data e as feitas. */
export function agruparTarefas(tarefas: Tarefa[], hoje: Dia): TarefasAgrupadas {
  const g: TarefasAgrupadas = { atrasadas: [], hoje: [], proximas: [], semData: [], feitas: [] }
  for (const t of [...tarefas].sort(porPrazo)) {
    if (t.excluida) continue
    if (t.feitaEm) g.feitas.push(t)
    else if (t.prazo == null) g.semData.push(t)
    else if (t.prazo < hoje) g.atrasadas.push(t)
    else if (t.prazo === hoje) g.hoje.push(t)
    else g.proximas.push(t)
  }
  g.feitas.sort((a, b) => ((a.feitaEm ?? '') < (b.feitaEm ?? '') ? 1 : -1))
  return g
}

/** Tarefas que entram no checklist do dia: as do dia e, se for hoje, as atrasadas. */
export function tarefasDoDia(tarefas: Tarefa[], dia: Dia, hoje: Dia): Tarefa[] {
  return tarefas
    .filter((t) => {
      if (t.excluida || t.prazo == null) return false
      if (t.feitaEm) return t.feitaEm === dia && t.prazo <= dia
      return t.prazo === dia || (dia === hoje && t.prazo < hoje)
    })
    .sort(porPrazo)
}
