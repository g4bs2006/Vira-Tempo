import { formatarDuracao } from '@/shared/lib/duracao'
import { formatarHorario } from '@/shared/lib/horario'
import { formatarNumero } from '@/shared/lib/numero'
import { vazio } from './valores'
import type { Campo, Id, Valor } from './tipos'

/** Resumo de um campo quando o grupo está fechado (plano, seção 8). */
export type Resumo =
  | { tipo: 'simnao'; sim: number; total: number; percentual: number }
  | { tipo: 'numero'; soma: number; media: number; minimo: number; maximo: number; n: number }
  | { tipo: 'duracao'; soma: number; media: number; n: number }
  | { tipo: 'selecao' | 'multiselecao'; contagens: { opcaoId: Id; n: number }[] }
  | { tipo: 'texto'; preenchidos: number; total: number }
  | { tipo: 'avaliacao'; media: number; n: number }
  | { tipo: 'horario'; medio: number | null; n: number }

function numeros(valores: Valor[]): number[] {
  return valores.filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
}

function media(ns: number[]): number {
  return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0
}

/** Média de horários no círculo do relógio (23:30 e 00:30 dão 00:00, não 12:00). */
export function horarioMedio(minutos: number[]): number | null {
  if (!minutos.length) return null
  let x = 0
  let y = 0
  for (const m of minutos) {
    const a = (m / 1440) * 2 * Math.PI
    x += Math.cos(a)
    y += Math.sin(a)
  }
  const ang = Math.atan2(y, x)
  return Math.round(((ang / (2 * Math.PI)) * 1440 + 1440) % 1440)
}

/** Resume os valores de um campo nas entradas do grupo. */
export function resumirCampo(campo: Campo, valores: Valor[]): Resumo {
  const c = campo.config
  switch (c.tipo) {
    case 'simnao': {
      const respondidos = valores.filter((v) => typeof v === 'boolean')
      const sim = respondidos.filter((v) => v === true).length
      const total = respondidos.length
      return { tipo: 'simnao', sim, total, percentual: total ? sim / total : 0 }
    }
    case 'numero': {
      const ns = numeros(valores)
      return {
        tipo: 'numero',
        soma: ns.reduce((a, b) => a + b, 0),
        media: media(ns),
        minimo: ns.length ? Math.min(...ns) : 0,
        maximo: ns.length ? Math.max(...ns) : 0,
        n: ns.length,
      }
    }
    case 'duracao': {
      const ns = numeros(valores)
      return {
        tipo: 'duracao',
        soma: ns.reduce((a, b) => a + b, 0),
        media: media(ns),
        n: ns.length,
      }
    }
    case 'selecao':
    case 'multiselecao': {
      const contagens = c.opcoes
        .map((o) => ({
          opcaoId: o.id,
          n: valores.filter((v) => v === o.id || (Array.isArray(v) && v.includes(o.id))).length,
        }))
        .filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n)
      return { tipo: c.tipo, contagens }
    }
    case 'texto':
      return {
        tipo: 'texto',
        preenchidos: valores.filter((v) => !vazio(v)).length,
        total: valores.length,
      }
    case 'avaliacao': {
      const ns = numeros(valores)
      return { tipo: 'avaliacao', media: media(ns), n: ns.length }
    }
    case 'horario': {
      const ns = numeros(valores)
      return { tipo: 'horario', medio: horarioMedio(ns), n: ns.length }
    }
  }
}

/** O resumo em uma linha de texto. Vazio quando não há o que resumir. */
export function textoDoResumo(campo: Campo, r: Resumo): string {
  switch (r.tipo) {
    case 'simnao':
      return r.total ? `${r.sim} de ${r.total} · ${Math.round(r.percentual * 100)}%` : ''
    case 'numero': {
      if (!r.n) return ''
      const u =
        campo.config.tipo === 'numero' && campo.config.unidade ? ` ${campo.config.unidade}` : ''
      return `${formatarNumero(r.soma, 1)}${u}`
    }
    case 'duracao':
      return r.n ? formatarDuracao(r.soma) : ''
    case 'selecao':
    case 'multiselecao': {
      const opcoes =
        campo.config.tipo === 'selecao' || campo.config.tipo === 'multiselecao'
          ? campo.config.opcoes
          : []
      return r.contagens
        .map((c) => `${opcoes.find((o) => o.id === c.opcaoId)?.nome ?? '?'} ${c.n}`)
        .join(' · ')
    }
    case 'texto':
      return r.preenchidos ? `${r.preenchidos} ${r.preenchidos === 1 ? 'nota' : 'notas'}` : ''
    case 'avaliacao':
      return r.n ? `média ${formatarNumero(r.media, 1)}` : ''
    case 'horario':
      return r.medio == null ? '' : `${formatarHorario(r.medio)} em média`
  }
}
