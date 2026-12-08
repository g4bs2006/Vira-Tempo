import { describe, expect, it } from 'vitest'
import type { Dia } from '@/shared/lib/datas'
import { calcularSaldo, ocorrenciaDoDia } from './saldo'
import type { Meta, PoliticaSaldo } from './tipos'

// 2026-12-07 é segunda-feira.
const SEG = '2026-12-07'
const TER = '2026-12-08'
const QUA = '2026-12-09'
const QUI = '2026-12-10'
const SEX = '2026-12-11'
const SAB = '2026-12-12'
const SEG2 = '2026-12-14'

const SEG_A_SEX = [1, 2, 3, 4, 5]

function meta(parcial: Partial<Meta> & { politica: PoliticaSaldo }): Meta {
  return {
    id: 'm',
    espacoId: 'e',
    periodoId: 'p',
    nome: 'Estudos',
    grupoId: 'g',
    campoId: 'c',
    agregacao: 'soma',
    alvos: [{ aPartirDe: '2026-01-01', valor: 240 }],
    frequencia: 'dia',
    diasDaSemana: SEG_A_SEX,
    ...parcial,
  }
}

function feitos(mapa: Record<Dia, number>) {
  return (d: Dia) => mapa[d] ?? 0
}

const SO_DIVIDA: PoliticaSaldo = { tipo: 'divida', tetoPorOcorrencia: 120 }

describe('calcularSaldo', () => {
  it('reproduz o exemplo do plano (4h seg–sex, só dívida, teto +2h)', () => {
    const r = calcularSaldo({
      meta: meta({ politica: SO_DIVIDA }),
      desde: SEG,
      ate: QUI,
      hoje: SEX,
      feitoNoDia: feitos({ [SEG]: 180, [TER]: 300, [QUA]: 0, [QUI]: 360 }),
      folgas: new Set(),
    })
    expect(r.map((o) => [o.inicio, o.metaDoDia, o.feito, o.saldoDepois])).toEqual([
      [SEG, 240, 180, -60],
      [TER, 300, 300, 0],
      [QUA, 240, 0, -240],
      [QUI, 360, 360, -120],
    ])
  })

  it('só dívida: fazer a mais não vira crédito', () => {
    const r = calcularSaldo({
      meta: meta({ politica: SO_DIVIDA }),
      desde: SEG,
      ate: TER,
      hoje: QUA,
      feitoNoDia: feitos({ [SEG]: 400, [TER]: 100 }),
      folgas: new Set(),
    })
    expect(r[0]!.saldoDepois).toBe(0)
    expect(r[1]!.metaDoDia).toBe(240)
    expect(r[1]!.saldoDepois).toBe(-140)
  })

  it('banco de horas: o crédito desconta da próxima meta', () => {
    const r = calcularSaldo({
      meta: meta({ politica: { tipo: 'banco', tetoPorOcorrencia: 120 } }),
      desde: SEG,
      ate: QUA,
      hoje: QUA,
      feitoNoDia: feitos({ [SEG]: 300, [TER]: 300 }),
      folgas: new Set(),
    })
    expect(r[0]!.saldoDepois).toBe(60)
    expect(r[1]!.metaDoDia).toBe(180)
    expect(r[1]!.saldoDepois).toBe(120)
    expect(r[2]!.metaDoDia).toBe(120)
    expect(r[2]!.ajuste).toBe(-120)
  })

  it('sem saldo: a meta é sempre a base', () => {
    const r = calcularSaldo({
      meta: meta({ politica: { tipo: 'sem' } }),
      desde: SEG,
      ate: TER,
      hoje: QUA,
      feitoNoDia: feitos({ [SEG]: 0 }),
      folgas: new Set(),
    })
    expect(r[1]!.metaDoDia).toBe(240)
    expect(r[1]!.saldoDepois).toBe(0)
  })

  it('teto por ocorrência limita quanto da dívida é cobrado', () => {
    const r = calcularSaldo({
      meta: meta({ politica: { tipo: 'divida', tetoPorOcorrencia: 60 } }),
      desde: SEG,
      ate: TER,
      hoje: TER,
      feitoNoDia: feitos({ [SEG]: 0 }),
      folgas: new Set(),
    })
    expect(r[1]!.metaDoDia).toBe(300)
    expect(r[1]!.ajuste).toBe(60)
  })

  it('dívida máxima: três dias esquecidos não viram 12h de dívida', () => {
    const r = calcularSaldo({
      meta: meta({ politica: { tipo: 'divida', tetoPorOcorrencia: 120, dividaMaxima: 300 } }),
      desde: SEG,
      ate: QUI,
      hoje: QUI,
      feitoNoDia: feitos({}),
      folgas: new Set(),
    })
    expect(r[2]!.saldoDepois).toBe(-300)
    expect(r[3]!.metaDoDia).toBe(360)
  })

  it('folga: a meta não vale e o saldo passa intacto', () => {
    const r = calcularSaldo({
      meta: meta({ politica: SO_DIVIDA }),
      desde: SEG,
      ate: QUA,
      hoje: QUI,
      feitoNoDia: feitos({ [SEG]: 180, [QUA]: 240 }),
      folgas: new Set([TER]),
    })
    expect(r[1]!).toMatchObject({ folga: true, metaDoDia: 0, saldoDepois: -60 })
    expect(r[2]!.metaDoDia).toBe(300)
    expect(r[2]!.saldoDepois).toBe(-60)
  })

  it('o dia corrente não conta até terminar', () => {
    const r = calcularSaldo({
      meta: meta({ politica: SO_DIVIDA }),
      desde: SEG,
      ate: TER,
      hoje: TER,
      feitoNoDia: feitos({ [SEG]: 240, [TER]: 0 }),
      folgas: new Set(),
    })
    const hoje = ocorrenciaDoDia(r, TER)!
    expect(hoje.terminada).toBe(false)
    expect(hoje.saldoDepois).toBe(0)
    expect(hoje.metaDoDia).toBe(240)
  })

  it('meta que muda de valor no meio do período', () => {
    const r = calcularSaldo({
      meta: meta({
        politica: SO_DIVIDA,
        alvos: [
          { aPartirDe: '2026-01-01', valor: 240 },
          { aPartirDe: QUA, valor: 120 },
        ],
      }),
      desde: SEG,
      ate: QUI,
      hoje: SEX,
      feitoNoDia: feitos({ [SEG]: 240, [TER]: 240, [QUA]: 60, [QUI]: 180 }),
      folgas: new Set(),
    })
    expect(r.map((o) => o.base)).toEqual([240, 240, 120, 120])
    expect(r[2]!.saldoDepois).toBe(-60)
    expect(r[3]!.metaDoDia).toBe(180)
    expect(r[3]!.saldoDepois).toBe(0)
  })

  it('metas que só valem em alguns dias da semana pulam os outros', () => {
    const r = calcularSaldo({
      meta: meta({ politica: SO_DIVIDA }),
      desde: SEX,
      ate: SEG2,
      hoje: SEG2,
      feitoNoDia: feitos({ [SEX]: 180, [SAB]: 600 }),
      folgas: new Set(),
    })
    expect(r.map((o) => o.inicio)).toEqual([SEX, SEG2])
    // o que foi feito no sábado não conta: a meta não vale no sábado
    expect(r[1]!.metaDoDia).toBe(300)
  })

  it('metas semanais contam a semana inteira', () => {
    const r = calcularSaldo({
      meta: meta({
        politica: { tipo: 'sem' },
        frequencia: 'semana',
        agregacao: 'contagem',
        alvos: [{ aPartirDe: '2026-01-01', valor: 3 }],
      }),
      desde: '2026-12-06',
      ate: SAB,
      hoje: QUA,
      feitoNoDia: feitos({ [SEG]: 1, [TER]: 1 }),
      folgas: new Set(),
    })
    expect(r).toHaveLength(1)
    expect(r[0]!).toMatchObject({
      inicio: '2026-12-06',
      fim: SAB,
      feito: 2,
      metaDoDia: 3,
      terminada: false,
    })
  })
})

describe('calcularSaldo com limite (no máximo, decisão 0014)', () => {
  const limite = (politica: PoliticaSaldo, valor = 100) =>
    meta({ politica, sentido: 'maximo', alvos: [{ aPartirDe: '2026-01-01', valor }] })

  it('passar do limite diminui o próximo; ficar abaixo não vira crédito na dívida', () => {
    const r = calcularSaldo({
      meta: limite({ tipo: 'divida' }),
      desde: SEG,
      ate: QUA,
      hoje: QUI,
      feitoNoDia: feitos({ [SEG]: 150, [TER]: 30, [QUA]: 100 }),
      folgas: new Set(),
    })
    expect(r.map((o) => [o.metaDoDia, o.saldoDepois])).toEqual([
      [100, -50],
      [50, 0],
      [100, 0],
    ])
  })

  it('banco: o que sobra do limite soma no próximo', () => {
    const r = calcularSaldo({
      meta: limite({ tipo: 'banco' }),
      desde: SEG,
      ate: TER,
      hoje: QUA,
      feitoNoDia: feitos({ [SEG]: 40 }),
      folgas: new Set(),
    })
    expect(r[0]!.saldoDepois).toBe(60)
    expect(r[1]!.metaDoDia).toBe(160)
  })

  it('o limite nunca fica negativo, mesmo com muita dívida', () => {
    const r = calcularSaldo({
      meta: limite({ tipo: 'divida' }),
      desde: SEG,
      ate: TER,
      hoje: QUA,
      feitoNoDia: feitos({ [SEG]: 500 }),
      folgas: new Set(),
    })
    expect(r[1]!.metaDoDia).toBe(0)
  })
})
