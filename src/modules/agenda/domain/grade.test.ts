import { describe, expect, it } from 'vitest'
import { arrumarNaGrade } from './grade'

describe('arrumarNaGrade', () => {
  it('itens separados ocupam a largura toda', () => {
    const p = arrumarNaGrade([
      { id: 'a', inicio: 480, fim: 540 },
      { id: 'b', inicio: 600, fim: 660 },
    ])
    expect(p.get('a')).toEqual({ coluna: 0, colunas: 1 })
    expect(p.get('b')).toEqual({ coluna: 0, colunas: 1 })
  })
  it('itens que se sobrepõem dividem a largura', () => {
    const p = arrumarNaGrade([
      { id: 'a', inicio: 480, fim: 600 },
      { id: 'b', inicio: 510, fim: 570 },
      { id: 'c', inicio: 580, fim: 620 },
    ])
    expect(p.get('a')).toEqual({ coluna: 0, colunas: 2 })
    expect(p.get('b')).toEqual({ coluna: 1, colunas: 2 })
    // c começa depois que b terminou: reaproveita a coluna 1
    expect(p.get('c')).toEqual({ coluna: 1, colunas: 2 })
  })
})
