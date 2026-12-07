import { describe, expect, it } from 'vitest'
import { codigoDoLink, iniciais, normalizarCodigo, ordenarMembros, type Membro } from './espaco'

describe('espaço compartilhado', () => {
  it('iniciais', () => {
    expect(iniciais('Ana Paula Souza')).toBe('AS')
    expect(iniciais('bruno')).toBe('B')
    expect(iniciais('  ')).toBe('?')
  })
  it('código do convite: aceita minúsculas, espaços e o link inteiro', () => {
    expect(normalizarCodigo('pne 3pm')).toBe('PNE3PM')
    expect(normalizarCodigo('PNE3P')).toBeNull()
    expect(normalizarCodigo('PNE3P0')).toBeNull() // 0 não existe no alfabeto
    expect(codigoDoLink('https://viratempo.vercel.app/convite/PNE3PM')).toBe('PNE3PM')
    expect(codigoDoLink('pne3pm')).toBe('PNE3PM')
  })
  it('membros: dono primeiro, quem saiu fica de fora', () => {
    const m = (nome: string, papel: Membro['papel'], saiu = false): Membro => ({
      usuarioId: nome,
      nome,
      papel,
      cor: 'azul',
      saiu,
    })
    expect(
      ordenarMembros([
        m('Carla', 'membro'),
        m('Ana', 'dono'),
        m('Bruno', 'membro'),
        m('Zé', 'membro', true),
      ]).map((x) => x.nome),
    ).toEqual(['Ana', 'Bruno', 'Carla'])
  })
})
