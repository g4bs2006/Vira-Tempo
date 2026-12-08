import { describe, expect, it } from 'vitest'
import {
  inferirTipo,
  lerData,
  lerHora,
  lerIntervalo,
  lerNumero,
  lerTabela,
  montarImportacao,
  pareceCabecalho,
  sugerirDestino,
} from './importacao'
import type { Campo } from './tipos'

const HOJE = '2026-12-08'
let n = 0
const novoId = () => `id${++n}`

const MATERIA: Campo = {
  id: 'materia',
  espacoId: 'e',
  grupoId: 'g',
  nome: 'Matéria',
  config: { tipo: 'selecao', opcoes: [{ id: 'fis', nome: 'Física', cor: 'azul' }] },
  obrigatorio: false,
}
const TEMPO: Campo = {
  id: 'tempo',
  espacoId: 'e',
  grupoId: 'g',
  nome: 'Tempo',
  config: { tipo: 'duracao' },
  obrigatorio: false,
}

describe('lerTabela', () => {
  it('lê o que se cola do Excel/Sheets (tab)', () => {
    expect(lerTabela('Data\tMatéria\n07/12\tFísica\n\n08/12\tQuímica\n')).toEqual([
      ['Data', 'Matéria'],
      ['07/12', 'Física'],
      ['08/12', 'Química'],
    ])
  })
  it('lê CSV com ponto e vírgula e aspas', () => {
    expect(lerTabela('Data;Obs\r\n07/12/2026;"Leu; e fez ""resumo"""')).toEqual([
      ['Data', 'Obs'],
      ['07/12/2026', 'Leu; e fez "resumo"'],
    ])
  })
})

describe('leitores', () => {
  it('datas de planilha', () => {
    expect(lerData('07/12/2026', HOJE)).toBe('2026-12-07')
    expect(lerData('7/1/27', HOJE)).toBe('2027-01-07')
    expect(lerData('seg 07/12', HOJE)).toBe('2026-12-07')
    expect(lerData('2026-12-07', HOJE)).toBe('2026-12-07')
    expect(lerData('46363', HOJE)).toBe('2026-12-07')
    expect(lerData('31/02/2026', HOJE)).toBeNull()
    expect(lerData('Física', HOJE)).toBeNull()
  })
  it('horas e intervalos', () => {
    expect(lerHora('14:00')).toBe(840)
    expect(lerHora('14h30')).toBe(870)
    expect(lerHora('14:00:00')).toBe(840)
    expect(lerHora('2:30 PM')).toBe(870)
    expect(lerIntervalo('14:00-15:30')).toEqual({ inicio: 840, fim: 930 })
    expect(lerIntervalo('8h às 10h')).toEqual({ inicio: 480, fim: 600 })
  })
  it('números no jeito brasileiro e no americano', () => {
    expect(lerNumero('R$ 1.234,56')).toBe(1234.56)
    expect(lerNumero('45,9')).toBe(45.9)
    expect(lerNumero('1234.56')).toBe(1234.56)
    expect(lerNumero('1.234')).toBe(1234)
    expect(lerNumero('20 pág.')).toBe(20)
    expect(lerNumero('Física')).toBeNull()
  })
})

describe('adivinhar', () => {
  it('tipo pelos valores', () => {
    expect(inferirTipo(['sim', 'não', 'x'])).toEqual({ tipo: 'simnao' })
    expect(inferirTipo(['R$ 10', '5,50'])).toEqual({ tipo: 'numero', unidade: 'R$' })
    expect(inferirTipo(['1:30', '2h', '45min'])).toEqual({ tipo: 'duracao' })
    expect(inferirTipo(['3', '4,5'])).toEqual({ tipo: 'numero' })
    expect(inferirTipo(['Física', 'Química', 'Física', 'Física'])).toEqual({ tipo: 'selecao' })
  })
  it('destino pelo cabeçalho e pelos valores', () => {
    const campos = [MATERIA, TEMPO]
    expect(sugerirDestino('Data', ['07/12'], campos, HOJE)).toEqual({ tipo: 'data' })
    expect(sugerirDestino('materia', ['Física'], campos, HOJE)).toEqual({
      tipo: 'campo',
      campoId: 'materia',
    })
    expect(sugerirDestino('Quando', ['14:00-15:00'], campos, HOJE, [{ tipo: 'data' }])).toEqual({
      tipo: 'horario',
    })
    expect(sugerirDestino('Assunto', ['Leis de Newton', 'Ondas'], campos, HOJE)).toMatchObject({
      tipo: 'novo',
      nome: 'Assunto',
    })
    expect(pareceCabecalho(['Data', 'Matéria'], HOJE)).toBe(true)
    expect(pareceCabecalho(['07/12', 'Física'], HOJE)).toBe(false)
  })
})

describe('montarImportacao', () => {
  it('cria as linhas, as opções novas e aponta os problemas', () => {
    const r = montarImportacao({
      linhas: [
        ['07/12', '14:00-15:30', 'Física', '1:30'],
        ['10/12', '', 'Química', '2h'],
        ['ontem', '', 'Física', '1h'],
        ['11/12', '', 'Física', 'muito'],
      ],
      primeiraLinha: 2,
      destinos: [
        { tipo: 'data' },
        { tipo: 'horario' },
        { tipo: 'campo', campoId: 'materia' },
        { tipo: 'campo', campoId: 'tempo' },
      ],
      campos: [MATERIA, TEMPO],
      modo: 'auto',
      hoje: HOJE,
      novoId,
    })
    expect(r.linhas).toHaveLength(3)
    expect(r.linhas[0]).toMatchObject({
      dia: '2026-12-07',
      inicio: 840,
      fim: 930,
      estado: 'realizada',
      valores: { materia: 'fis', tempo: 90 },
    })
    expect(r.linhas[1]!.estado).toBe('planejada')
    const quimica = (r.campos[0]!.config as { opcoes: { nome: string; id: string }[] }).opcoes.find(
      (o) => o.nome === 'Química',
    )!
    expect(r.linhas[1]!.valores.materia).toBe(quimica.id)
    expect(r.problemas).toEqual([
      { linha: 4, motivo: 'data "ontem" não reconhecida' },
      { linha: 5, motivo: 'Tempo: "muito" não é duração' },
    ])
  })
})
