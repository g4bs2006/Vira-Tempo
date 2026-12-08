import { diaDaSemana, inicioDaSemana, somarDias, type Dia } from '@/shared/lib/datas'
import type { Meta } from './tipos'

/** Uma vez em que a meta vale: um dia, ou uma semana para metas semanais. */
export interface Ocorrencia {
  /** Primeiro dia da ocorrência. */
  inicio: Dia
  /** Último dia da ocorrência. */
  fim: Dia
  /** Valor da meta sem saldo. */
  base: number
  /** Valor da meta já com a dívida cobrada (ou o crédito descontado). */
  metaDoDia: number
  /** Parte da meta do dia que veio de dívida (positiva) ou crédito (negativa). */
  ajuste: number
  feito: number
  folga: boolean
  /** Já terminou? Só ocorrências terminadas mexem no saldo. */
  terminada: boolean
  saldoAntes: number
  saldoDepois: number
}

export interface EntradaDoSaldo {
  meta: Meta
  /** Primeiro dia que conta (início do período; o saldo zera ao trocar de período). */
  desde: Dia
  /** Último dia a calcular, inclusive. */
  ate: Dia
  /** Dia de hoje. O dia corrente só gera dívida depois que termina. */
  hoje: Dia
  /** Quanto foi feito em cada dia (já agregado: soma ou contagem). */
  feitoNoDia: (dia: Dia) => number
  folgas: ReadonlySet<Dia>
}

/** Valor da meta vigente num dia. */
export function alvoNoDia(meta: Meta, dia: Dia): number {
  let valor = meta.alvos[0]?.valor ?? 0
  for (const a of meta.alvos) if (a.aPartirDe <= dia) valor = a.valor
  return valor
}

function ocorrenciasDoIntervalo(meta: Meta, desde: Dia, ate: Dia): { inicio: Dia; fim: Dia }[] {
  const lista: { inicio: Dia; fim: Dia }[] = []
  if (meta.frequencia === 'semana') {
    for (let s = inicioDaSemana(desde); s <= ate; s = somarDias(s, 7)) {
      lista.push({ inicio: s < desde ? desde : s, fim: somarDias(s, 6) })
    }
    return lista
  }
  for (let d = desde; d <= ate; d = somarDias(d, 1)) {
    if (meta.diasDaSemana.includes(diaDaSemana(d))) lista.push({ inicio: d, fim: d })
  }
  return lista
}

/**
 * O "vira-tempo" (plano 10.1, decisão 0002). Percorre as ocorrências da meta em
 * ordem e calcula o saldo a partir do histórico. Nada é guardado.
 *
 * - `saldo = saldo anterior + (feito − base)`, limitado pelos tetos;
 * - `meta do dia = base + o quanto da dívida o teto deixa cobrar`;
 * - banco de horas: o crédito desconta da meta do dia (até o teto);
 * - folga: a meta não vale e o saldo passa intacto;
 * - a ocorrência em curso (que inclui hoje) não mexe no saldo.
 */
export function calcularSaldo(e: EntradaDoSaldo): Ocorrencia[] {
  const { meta, politica } = { meta: e.meta, politica: e.meta.politica }
  // limite (decisão 0014): o saldo é o que sobrou do limite; dívida = passou dele
  const limite = meta.sentido === 'maximo'
  const teto = politica.tipo === 'sem' ? 0 : (politica.tetoPorOcorrencia ?? Infinity)
  const dividaMaxima = politica.tipo === 'sem' ? 0 : (politica.dividaMaxima ?? Infinity)

  let saldo = 0
  const resultado: Ocorrencia[] = []

  for (const { inicio, fim } of ocorrenciasDoIntervalo(meta, e.desde, e.ate)) {
    const base = alvoNoDia(meta, inicio)
    const diasDaOcorrencia: Dia[] = []
    for (let d = inicio; d <= fim && d <= e.ate; d = somarDias(d, 1)) diasDaOcorrencia.push(d)
    const feito = diasDaOcorrencia.reduce((s, d) => s + e.feitoNoDia(d), 0)
    const terminada = fim < e.hoje
    const folga = meta.frequencia === 'dia' && e.folgas.has(inicio)

    // meta mínima: dívida aumenta a meta, crédito diminui. Limite: o contrário.
    let ajuste = 0
    if (!folga && politica.tipo !== 'sem') {
      if (saldo < 0) ajuste = limite ? -Math.min(-saldo, teto, base) : Math.min(-saldo, teto)
      else if (saldo > 0 && politica.tipo === 'banco')
        ajuste = limite ? Math.min(saldo, teto) : -Math.min(saldo, teto, base)
    }
    const metaDoDia = folga ? 0 : Math.max(0, base + ajuste)

    const saldoAntes = saldo
    if (terminada && !folga) {
      if (politica.tipo === 'sem') saldo = 0
      else {
        saldo = saldo + (limite ? base - feito : feito - base)
        if (politica.tipo === 'divida') saldo = Math.min(saldo, 0)
        saldo = Math.max(saldo, -dividaMaxima)
      }
    }

    resultado.push({
      inicio,
      fim,
      base: folga ? 0 : base,
      metaDoDia,
      ajuste: folga ? 0 : ajuste,
      feito,
      folga,
      terminada,
      saldoAntes,
      saldoDepois: saldo,
    })
  }
  return resultado
}

/** A ocorrência que contém o dia, se a meta vale nele. */
export function ocorrenciaDoDia(ocorrencias: Ocorrencia[], dia: Dia): Ocorrencia | undefined {
  return ocorrencias.find((o) => o.inicio <= dia && dia <= o.fim)
}
