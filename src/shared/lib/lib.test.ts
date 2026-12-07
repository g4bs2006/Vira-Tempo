import { describe, expect, it } from 'vitest'
import { diaDaSemana, hoje, inicioDaSemana, intervaloDeDias, somarDias } from './datas'
import { formatarDuracao, lerDuracao } from './duracao'
import { formatarHorario, lerHorario } from './horario'
import { lerNumero } from './numero'

describe('datas', () => {
  it('soma dias atravessando mês e ano', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('semana começa no domingo', () => {
    expect(diaDaSemana('2026-12-06')).toBe(0)
    expect(inicioDaSemana('2026-12-10')).toBe('2026-12-06')
  })
  it('hoje usa o fuso de São Paulo', () => {
    // 02:00 UTC de 07/12 ainda é 06/12 em São Paulo (UTC−3)
    expect(hoje(new Date(Date.UTC(2026, 11, 7, 2, 0)))).toBe('2026-12-06')
  })
  it('intervalo inclui as pontas', () => {
    expect(intervaloDeDias('2026-12-05', '2026-12-07')).toEqual([
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
    ])
  })
})

describe('duração', () => {
  it.each([
    ['1h30', 90],
    ['90min', 90],
    ['1:30', 90],
    ['2h', 120],
    ['1,5h', 90],
    ['45', 45],
    ['2', 120],
    ['8', 480],
    ['12', 720],
    ['13', 13],
    ['0', 0],
    ['1h 30', 90],
  ])('lê %s', (texto, minutos) => {
    expect(lerDuracao(texto)).toBe(minutos)
  })
  it('recusa texto inválido', () => {
    expect(lerDuracao('abc')).toBeNull()
  })
  it('formata', () => {
    expect(formatarDuracao(240)).toBe('4h')
    expect(formatarDuracao(90)).toBe('1h30')
    expect(formatarDuracao(45)).toBe('45min')
  })
})

describe('horário', () => {
  it.each([
    ['1430', 870],
    ['14h30', 870],
    ['14:30', 870],
    ['14h', 840],
    ['9', 540],
    ['930', 570],
  ])('lê %s', (texto, minutos) => {
    expect(lerHorario(texto)).toBe(minutos)
  })
  it('recusa hora impossível', () => {
    expect(lerHorario('2561')).toBeNull()
  })
  it('formata', () => {
    expect(formatarHorario(870)).toBe('14:30')
  })
})

describe('número', () => {
  it('aceita vírgula', () => {
    expect(lerNumero('12,5')).toBe(12.5)
    expect(lerNumero('x')).toBeNull()
  })
})

describe('meses', async () => {
  const { inicioDoMes, somarMeses } = await import('./datas')
  it('início do mês e somar meses (com fim de mês)', () => {
    expect(inicioDoMes('2026-12-06')).toBe('2026-12-01')
    expect(somarMeses('2026-12-06', 1)).toBe('2027-01-06')
    expect(somarMeses('2027-01-31', 1)).toBe('2027-02-28')
    expect(somarMeses('2027-01-15', -2)).toBe('2026-11-15')
  })
})
