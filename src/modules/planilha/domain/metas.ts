import { somarDias, type Dia } from '@/shared/lib/datas'
import { calcularSaldo, ocorrenciaDoDia, type Ocorrencia } from './saldo'
import type { Entrada, Folga, Meta, Periodo } from './tipos'

/** O período nomeado que contém o dia, ou o padrão. */
export function periodoDoDia(periodos: Periodo[], dia: Dia): Periodo | undefined {
  const nomeado = periodos.find(
    (p) => !p.padrao && p.inicio != null && p.fim != null && p.inicio <= dia && dia <= p.fim,
  )
  return nomeado ?? periodos.find((p) => p.padrao)
}

/**
 * Primeiro dia que conta para o saldo: o início do período. No padrão, o dia
 * seguinte ao fim do último período nomeado antes do dia (o saldo zera ao
 * entrar ou sair de um período nomeado).
 */
export function inicioDaContagem(
  periodos: Periodo[],
  periodo: Periodo,
  dia: Dia,
  inicioDoHistorico: Dia,
): Dia {
  if (!periodo.padrao && periodo.inicio) return periodo.inicio
  let inicio = inicioDoHistorico
  for (const p of periodos) {
    if (p.padrao || !p.fim || p.fim >= dia) continue
    const depois = somarDias(p.fim, 1)
    if (depois > inicio) inicio = depois
  }
  return inicio
}

function bate(v: unknown, opcaoId: string): boolean {
  return v === opcaoId || (Array.isArray(v) && v.includes(opcaoId))
}

/** A entrada conta para a meta? Meta de uma pessoa só conta o que ela fez (decisão 0013). */
export function contaParaAMeta(meta: Pick<Meta, 'pessoaId'>, e: Pick<Entrada, 'autorId'>): boolean {
  return !meta.pessoaId || !e.autorId || e.autorId === meta.pessoaId
}

/** Os dias de folga que valem para a meta: os da turma e, numa meta de pessoa, os dela. */
export function folgasDaMeta(meta: Pick<Meta, 'pessoaId'>, folgas: Folga[]): Set<Dia> {
  return new Set(
    folgas.filter((f) => !f.pessoaId || f.pessoaId === meta.pessoaId).map((f) => f.dia),
  )
}

/** Quanto da meta foi feito num dia: soma ou contagem das entradas realizadas. */
export function feitoNoDia(meta: Meta, entradas: Entrada[], dia: Dia): number {
  let total = 0
  for (const e of entradas) {
    if (e.excluida || e.dia !== dia || e.grupoId !== meta.grupoId || e.estado !== 'realizada')
      continue
    if (!contaParaAMeta(meta, e)) continue
    if (meta.filtro && !bate(e.realizado[meta.filtro.campoId], meta.filtro.opcaoId)) continue
    const v = e.realizado[meta.campoId]
    if (meta.agregacao === 'soma') total += typeof v === 'number' ? v : 0
    else if (v === true || (v != null && v !== false && v !== '')) total += 1
  }
  return total
}

/** Quanto está planejado (ainda não fechado) para a meta num dia. */
export function planejadoNoDia(meta: Meta, entradas: Entrada[], dia: Dia): number {
  let total = 0
  for (const e of entradas) {
    if (e.excluida || e.dia !== dia || e.grupoId !== meta.grupoId || e.estado !== 'planejada')
      continue
    if (!contaParaAMeta(meta, e)) continue
    const v = e.planejado[meta.campoId]
    if (meta.agregacao === 'soma') total += typeof v === 'number' ? v : 0
    else total += 1
  }
  return total
}

/** Cumpriu a meta? Pelo menos: chegou lá. Limite: não passou (decisão 0014). */
export function cumpriu(meta: Pick<Meta, 'sentido'>, feito: number, alvo: number): boolean {
  return meta.sentido === 'maximo' ? feito <= alvo : feito >= alvo
}

export interface ProgressoDaMeta {
  meta: Meta
  ocorrencia: Ocorrencia
  /** 0 a 1. */
  fracao: number
  atingida: boolean
  /** Limite: já passou hoje. */
  estourou: boolean
  /** Ocorrências seguidas, já terminadas, com a meta cumprida (num limite zero: dias limpos). */
  sequencia: number
  /** Parte da meta que é dívida de antes. */
  divida: number
  /** A ocorrência anterior (de onde veio a dívida). */
  anterior?: Ocorrencia
}

/** Progresso de cada meta no dia, já com a dívida. */
export function progressoDasMetas(e: {
  metas: Meta[]
  periodos: Periodo[]
  entradas: Entrada[]
  folgas: Folga[]
  dia: Dia
  hoje: Dia
  inicioDoHistorico: Dia
}): ProgressoDaMeta[] {
  const periodo = periodoDoDia(e.periodos, e.dia)
  if (!periodo) return []
  const desde = inicioDaContagem(e.periodos, periodo, e.dia, e.inicioDoHistorico)
  const resultado: ProgressoDaMeta[] = []
  for (const meta of e.metas) {
    if (meta.periodoId !== periodo.id) continue
    const ocorrencias = calcularSaldo({
      meta,
      desde,
      ate: e.dia,
      hoje: e.hoje,
      feitoNoDia: (d) => feitoNoDia(meta, e.entradas, d),
      folgas: folgasDaMeta(meta, e.folgas),
    })
    const ocorrencia = ocorrenciaDoDia(ocorrencias, e.dia)
    if (!ocorrencia || ocorrencia.folga) continue
    const anterior = [...ocorrencias].reverse().find((o) => o.fim < ocorrencia.inicio && !o.folga)
    // semana: o "feito" é da semana até o dia de referência
    const limite = meta.sentido === 'maximo'
    const fracao =
      ocorrencia.metaDoDia > 0
        ? ocorrencia.feito / ocorrencia.metaDoDia
        : limite
          ? ocorrencia.feito > 0
            ? 1
            : 0
          : 1
    let sequencia = 0
    for (const o of [...ocorrencias].reverse()) {
      if (!o.terminada || o.folga) continue
      if (!cumpriu(meta, o.feito, o.metaDoDia)) break
      sequencia++
    }
    resultado.push({
      meta,
      ocorrencia,
      fracao: Math.min(1, fracao),
      atingida: cumpriu(meta, ocorrencia.feito, ocorrencia.metaDoDia),
      estourou: limite && ocorrencia.feito > ocorrencia.metaDoDia,
      sequencia,
      divida: Math.max(0, limite ? -ocorrencia.ajuste : ocorrencia.ajuste),
      anterior,
    })
  }
  return resultado
}
