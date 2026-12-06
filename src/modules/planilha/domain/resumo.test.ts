import { describe, expect, it } from 'vitest'
import { horarioMedio, resumirCampo, textoDoResumo } from './resumo'
import type { Campo, ConfigCampo } from './tipos'

function campo(config: ConfigCampo): Campo {
  return { id: 'c', espacoId: 'e', grupoId: 'g', nome: 'Campo', config, obrigatorio: false }
}

const MATERIA = campo({
  tipo: 'selecao',
  opcoes: [
    { id: 'calc', nome: 'Cálculo', cor: 'azul' },
    { id: 'fis', nome: 'Física', cor: 'roxo' },
    { id: 'ing', nome: 'Inglês', cor: 'verde' },
  ],
})

describe('resumirCampo', () => {
  it('sim/não: contagem de sim e percentual', () => {
    const c = campo({ tipo: 'simnao' })
    const r = resumirCampo(c, [true, false, true, null, true])
    expect(r).toEqual({ tipo: 'simnao', sim: 3, total: 4, percentual: 0.75 })
    expect(textoDoResumo(c, r)).toBe('3 de 4 · 75%')
  })

  it('número: soma, média, mínimo e máximo', () => {
    const c = campo({ tipo: 'numero', unidade: 'pág.' })
    const r = resumirCampo(c, [10, 20, null, 30])
    expect(r).toEqual({ tipo: 'numero', soma: 60, media: 20, minimo: 10, maximo: 30, n: 3 })
    expect(textoDoResumo(c, r)).toBe('60 pág.')
  })

  it('duração: soma e média', () => {
    const c = campo({ tipo: 'duracao' })
    const r = resumirCampo(c, [90, 60, 120])
    expect(r).toEqual({ tipo: 'duracao', soma: 270, media: 90, n: 3 })
    expect(textoDoResumo(c, r)).toBe('4h30')
  })

  it('seleção: contagem por opção, da maior para a menor', () => {
    const r = resumirCampo(MATERIA, ['calc', 'fis', 'calc', null])
    expect(r).toEqual({
      tipo: 'selecao',
      contagens: [
        { opcaoId: 'calc', n: 2 },
        { opcaoId: 'fis', n: 1 },
      ],
    })
    expect(textoDoResumo(MATERIA, r)).toBe('Cálculo 2 · Física 1')
  })

  it('multisseleção: conta cada opção marcada', () => {
    const c = campo({ ...MATERIA.config, tipo: 'multiselecao' } as ConfigCampo)
    const r = resumirCampo(c, [['calc', 'ing'], ['ing'], []])
    expect(r).toMatchObject({
      contagens: [
        { opcaoId: 'ing', n: 2 },
        { opcaoId: 'calc', n: 1 },
      ],
    })
  })

  it('texto: quantos preenchidos', () => {
    const c = campo({ tipo: 'texto' })
    const r = resumirCampo(c, ['a', '', null, 'b'])
    expect(r).toEqual({ tipo: 'texto', preenchidos: 2, total: 4 })
    expect(textoDoResumo(c, r)).toBe('2 notas')
  })

  it('avaliação: média', () => {
    const c = campo({ tipo: 'avaliacao', escala: 5 })
    const r = resumirCampo(c, [4, 5, 3])
    expect(r).toEqual({ tipo: 'avaliacao', media: 4, n: 3 })
    expect(textoDoResumo(c, r)).toBe('média 4')
  })

  it('horário: média no relógio, atravessando a meia-noite', () => {
    expect(horarioMedio([23 * 60 + 30, 30])).toBe(0)
    const c = campo({ tipo: 'horario' })
    const r = resumirCampo(c, [7 * 60, 8 * 60])
    expect(textoDoResumo(c, r)).toBe('07:30 em média')
  })

  it('sem valores: texto vazio', () => {
    const c = campo({ tipo: 'duracao' })
    expect(textoDoResumo(c, resumirCampo(c, []))).toBe('')
  })
})
