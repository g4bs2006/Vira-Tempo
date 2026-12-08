import { inicioDaSemana, somarDias, type Dia } from '@/shared/lib/datas'
import { contaParaAMeta, feitoNoDia, folgasDaMeta, inicioDaContagem, periodoDoDia } from './metas'
import { resumirCampo, type Resumo } from './resumo'
import { calcularSaldo } from './saldo'
import type { Campo, Entrada, Folga, Grupo, Meta, Periodo } from './tipos'

/** Um ponto da série de uma meta: um dia (ou uma semana). */
export interface PontoDaMeta {
  inicio: Dia
  fim: Dia
  /** Meta do dia, já com a dívida. */
  meta: number
  feito: number
  /** O que foi planejado (blocos com valores planejados, feitos ou não). */
  planejado: number
  /** Saldo depois desta ocorrência (negativo = dívida). */
  saldo: number
  folga: boolean
  terminada: boolean
}

/** Quanto foi planejado num dia: todo bloco que teve plano, feito ou não. */
export function planejadoTotalNoDia(meta: Meta, entradas: Entrada[], dia: Dia): number {
  let total = 0
  for (const e of entradas) {
    if (
      e.excluida ||
      e.dia !== dia ||
      e.grupoId !== meta.grupoId ||
      !Object.keys(e.planejado).length ||
      !contaParaAMeta(meta, e)
    )
      continue
    const v = e.planejado[meta.campoId]
    total += meta.agregacao === 'soma' ? (typeof v === 'number' ? v : 0) : 1
  }
  return total
}

/**
 * A série de uma meta entre dois dias (fase 5): meta, feito, planejado e
 * saldo de cada ocorrência. O saldo vem do mesmo cálculo da tela Hoje (0002).
 */
export function serieDaMeta(e: {
  meta: Meta
  periodos: Periodo[]
  entradas: Entrada[]
  folgas: Folga[]
  de: Dia
  ate: Dia
  hoje: Dia
  inicioDoHistorico: Dia
}): PontoDaMeta[] {
  const periodo = e.periodos.find((p) => p.id === e.meta.periodoId)
  if (!periodo) return []
  // a contagem começa no início do período (ou depois do último período nomeado, no padrão)
  const desde = periodo.padrao
    ? inicioDaContagem(e.periodos, periodo, e.ate, e.inicioDoHistorico)
    : (periodo.inicio ?? e.inicioDoHistorico)
  const ate = periodo.fim && periodo.fim < e.ate ? periodo.fim : e.ate
  if (desde > ate) return []
  const ocorrencias = calcularSaldo({
    meta: e.meta,
    desde,
    ate,
    hoje: e.hoje,
    feitoNoDia: (d) => feitoNoDia(e.meta, e.entradas, d),
    folgas: folgasDaMeta(e.meta, e.folgas),
  })
  return ocorrencias
    .filter((o) => o.fim >= e.de && o.inicio <= e.ate)
    .filter((o) => periodoDoDia(e.periodos, o.inicio)?.id === periodo.id)
    .map((o) => {
      let planejado = 0
      for (let d = o.inicio; d <= o.fim; d = somarDias(d, 1))
        planejado += planejadoTotalNoDia(e.meta, e.entradas, d)
      return {
        inicio: o.inicio,
        fim: o.fim,
        meta: o.metaDoDia,
        feito: o.feito,
        planejado,
        saldo: o.saldoDepois,
        folga: o.folga,
        terminada: o.terminada,
      }
    })
}

export interface RevisaoDeMeta {
  meta: Meta
  ocorrencias: number
  cumpridas: number
  feito: number
  pedido: number
  /** Feito na semana anterior, para comparar. */
  feitoAntes: number
}

export interface RevisaoDeFicha {
  grupo: Grupo
  campo: Campo
  resumo: Resumo
}

export interface RevisaoDaSemana {
  de: Dia
  ate: Dia
  metas: RevisaoDeMeta[]
  /** Totais por grupo de atividade: o primeiro campo de duração ou número. */
  grupos: { grupo: Grupo; campo: Campo; total: number; totalAntes: number }[]
  fichas: RevisaoDeFicha[]
  diasComRegistro: number
}

/** A revisão da semana (domingo a sábado do dia dado). */
export function revisaoDaSemana(e: {
  metas: Meta[]
  grupos: Grupo[]
  campos: Campo[]
  periodos: Periodo[]
  entradas: Entrada[]
  folgas: Folga[]
  dia: Dia
  hoje: Dia
  inicioDoHistorico: Dia
}): RevisaoDaSemana {
  const de = inicioDaSemana(e.dia)
  const ate = somarDias(de, 6)
  const deAntes = somarDias(de, -7)
  const ateAntes = somarDias(de, -1)
  const daSemana = (x: Entrada, a: Dia, b: Dia) =>
    !x.excluida && x.estado === 'realizada' && x.dia >= a && x.dia <= b

  const metas: RevisaoDeMeta[] = []
  const vistas = new Set<string>()
  for (const meta of e.metas) {
    const serie = serieDaMeta({ ...e, meta, de, ate })
    if (!serie.length) continue
    const chave = `${meta.grupoId}:${meta.campoId}:${meta.nome}`
    if (vistas.has(chave)) continue
    vistas.add(chave)
    const contadas = serie.filter((p) => !p.folga && p.inicio <= e.hoje)
    let feitoAntes = 0
    for (let d = deAntes; d <= ateAntes; d = somarDias(d, 1))
      feitoAntes += feitoNoDia(meta, e.entradas, d)
    metas.push({
      meta,
      ocorrencias: contadas.length,
      cumpridas: contadas.filter((p) =>
        meta.sentido === 'maximo' ? p.feito <= p.meta : p.feito >= p.meta && p.meta > 0,
      ).length,
      feito: contadas.reduce((s, p) => s + p.feito, 0),
      pedido: contadas.reduce((s, p) => s + p.meta, 0),
      feitoAntes,
    })
  }

  const grupos = e.grupos
    .filter((g) => g.tipo === 'repetivel')
    .flatMap((grupo) => {
      const campo = grupo.campoIds
        .map((id) => e.campos.find((c) => c.id === id))
        .find((c) => c?.config.tipo === 'duracao' || c?.config.tipo === 'numero')
      if (!campo) return []
      const soma = (a: Dia, b: Dia) =>
        e.entradas
          .filter((x) => x.grupoId === grupo.id && daSemana(x, a, b))
          .reduce(
            (s, x) =>
              s +
              (typeof x.realizado[campo.id] === 'number' ? (x.realizado[campo.id] as number) : 0),
            0,
          )
      const total = soma(de, ate)
      const totalAntes = soma(deAntes, ateAntes)
      return total || totalAntes ? [{ grupo, campo, total, totalAntes }] : []
    })

  const fichas: RevisaoDeFicha[] = e.grupos
    .filter((g) => g.tipo === 'ficha')
    .flatMap((grupo) =>
      grupo.campoIds.flatMap((id) => {
        const campo = e.campos.find((c) => c.id === id)
        if (!campo || campo.config.tipo === 'texto') return []
        const valores = e.entradas
          .filter((x) => x.grupoId === grupo.id && daSemana(x, de, ate))
          .map((x) => x.realizado[campo.id] ?? null)
        const resumo = resumirCampo(campo, valores)
        const temAlgo = valores.some((v) => v != null)
        return temAlgo ? [{ grupo, campo, resumo }] : []
      }),
    )

  const diasComRegistro = new Set(e.entradas.filter((x) => daSemana(x, de, ate)).map((x) => x.dia))
    .size
  return { de, ate, metas, grupos, fichas, diasComRegistro }
}
