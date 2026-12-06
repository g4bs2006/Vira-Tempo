import { describe, expect, it } from 'vitest'
import { blocosParaModelo, entradasDoModelo, resumoDoModelo, type Modelo } from './modelos'
import type { Entrada } from './tipos'

function e(p: Partial<Entrada>): Entrada {
  return {
    id: Math.random().toString(),
    espacoId: 'e',
    grupoId: 'estudos',
    dia: '2026-12-07',
    estado: 'planejada',
    planejado: { t: 60 },
    realizado: {},
    inicio: 480,
    fim: 540,
    excluida: false,
    criadaEm: 0,
    ...p,
  }
}

describe('modelos', () => {
  const entradas = [
    e({ dia: '2026-12-07', inicio: 840 }),
    e({ dia: '2026-12-07', estado: 'realizada', realizado: { t: 90 }, inicio: 480 }),
    e({ dia: '2026-12-08' }),
    e({ dia: '2026-12-09', estado: 'naofeita' }),
    e({ dia: '2026-12-07', grupoId: 'dieta' }),
  ]
  it('modelo do dia: blocos de grupos repetíveis, na ordem; o feito vira plano', () => {
    const b = blocosParaModelo(entradas, new Set(['estudos']), 'dia', '2026-12-07')
    expect(b.map((x) => [x.inicio, x.valores.t])).toEqual([
      [480, 90],
      [840, 60],
    ])
  })
  it('modelo da semana guarda o dia da semana; não feito fica de fora', () => {
    const b = blocosParaModelo(entradas, new Set(['estudos']), 'semana', '2026-12-09')
    expect(b.map((x) => x.diaDaSemana)).toEqual([1, 1, 2])
  })
  it('aplicar a semana planeja cada dia, sem mexer nos dias que passaram', () => {
    const m: Modelo = {
      id: 'm',
      espacoId: 'e',
      nome: 'Semana de estudo',
      tipo: 'semana',
      blocos: blocosParaModelo(entradas, new Set(['estudos']), 'semana', '2026-12-07'),
    }
    let n = 0
    const r = entradasDoModelo(m, '2026-12-16', '2026-12-15', 'e', () => `n${++n}`)
    // semana de 13/12: segunda (14) já passou; terça (15) entra
    expect(r.map((x) => x.dia)).toEqual(['2026-12-15'])
    expect(r[0]).toMatchObject({ estado: 'planejada', planejado: { t: 60 } })
    expect(resumoDoModelo(m)).toBe('3 blocos em 2 dias')
  })
})
