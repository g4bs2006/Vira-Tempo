import { diaDaSemana, inicioDaSemana, somarDias, type Dia } from '@/shared/lib/datas'
import type { Entrada, Id, Valores } from './tipos'

/** Um bloco de um modelo: o que, quando e com quais valores. */
export interface BlocoDeModelo {
  grupoId: Id
  /** 0 = domingo. No modelo de dia é sempre 0. */
  diaDaSemana: number
  inicio: number | null
  fim: number | null
  valores: Valores
}

/** Modelo: conjunto de blocos para aplicar num dia ou numa semana (plano, seção 7). */
export interface Modelo {
  id: Id
  espacoId: Id
  nome: string
  tipo: 'dia' | 'semana'
  blocos: BlocoDeModelo[]
}

function blocoDe(e: Entrada, semana: boolean): BlocoDeModelo {
  return {
    grupoId: e.grupoId,
    diaDaSemana: semana ? diaDaSemana(e.dia) : 0,
    inicio: e.inicio,
    fim: e.fim,
    valores: { ...(e.estado === 'realizada' ? e.realizado : e.planejado) },
  }
}

const ordem = (a: BlocoDeModelo, b: BlocoDeModelo) =>
  a.diaDaSemana - b.diaDaSemana || (a.inicio ?? 1440) - (b.inicio ?? 1440)

/**
 * Os blocos de um dia (ou da semana do dia) viram modelo. Entram os blocos de
 * grupos repetíveis, planejados ou feitos (o que foi feito vira o plano).
 */
export function blocosParaModelo(
  entradas: Entrada[],
  repetiveis: ReadonlySet<Id>,
  tipo: 'dia' | 'semana',
  dia: Dia,
): BlocoDeModelo[] {
  const de = tipo === 'dia' ? dia : inicioDaSemana(dia)
  const ate = tipo === 'dia' ? dia : somarDias(de, 6)
  return entradas
    .filter(
      (e) =>
        !e.excluida &&
        repetiveis.has(e.grupoId) &&
        e.estado !== 'naofeita' &&
        e.dia >= de &&
        e.dia <= ate,
    )
    .map((e) => blocoDe(e, tipo === 'semana'))
    .sort(ordem)
}

/**
 * Aplicar um modelo: blocos planejados no dia (ou em cada dia da semana do
 * dia). Dias que já passaram ficam de fora.
 */
export function entradasDoModelo(
  modelo: Modelo,
  dia: Dia,
  hoje: Dia,
  espacoId: Id,
  novoId: () => Id,
  agora = Date.now(),
): Entrada[] {
  const inicio = modelo.tipo === 'dia' ? dia : inicioDaSemana(dia)
  return modelo.blocos
    .map((b, i) => ({
      b,
      alvo: modelo.tipo === 'dia' ? inicio : somarDias(inicio, b.diaDaSemana),
      i,
    }))
    .filter(({ alvo }) => alvo >= hoje)
    .map(({ b, alvo, i }) => ({
      id: novoId(),
      espacoId,
      grupoId: b.grupoId,
      dia: alvo,
      estado: 'planejada' as const,
      planejado: { ...b.valores },
      realizado: {},
      inicio: b.inicio,
      fim: b.fim,
      excluida: false,
      criadaEm: agora + i,
    }))
}

/** "3 blocos · seg a sex" para mostrar o modelo. */
export function resumoDoModelo(m: Modelo): string {
  const n = m.blocos.length
  const blocos = `${n} ${n === 1 ? 'bloco' : 'blocos'}`
  if (m.tipo === 'dia') return blocos
  const dias = new Set(m.blocos.map((b) => b.diaDaSemana)).size
  return `${blocos} em ${dias} ${dias === 1 ? 'dia' : 'dias'}`
}
