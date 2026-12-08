import { describe, expect, it } from 'vitest'
import { blocosSeguintes, proximoBloco, valoresPadrao } from './padroes'
import type { Campo, Entrada, Grupo } from './tipos'

const GRUPO: Grupo = {
  id: 'g',
  espacoId: 'e',
  nome: 'Estudos',
  icone: 'livro',
  tipo: 'repetivel',
  campoIds: ['tempo', 'materia', 'nota'],
}
const CAMPOS: Campo[] = [
  {
    id: 'tempo',
    espacoId: 'e',
    grupoId: 'g',
    nome: 'Tempo',
    config: { tipo: 'duracao' },
    obrigatorio: true,
    padrao: { tipo: 'fixo', valor: 60 },
  },
  {
    id: 'materia',
    espacoId: 'e',
    grupoId: 'g',
    nome: 'Matéria',
    config: { tipo: 'selecao', opcoes: [] },
    obrigatorio: false,
    padrao: { tipo: 'ultimo' },
  },
  {
    id: 'nota',
    espacoId: 'e',
    grupoId: 'g',
    nome: 'Conteúdo',
    config: { tipo: 'texto' },
    obrigatorio: false,
  },
]

function entrada(p: Partial<Entrada>): Entrada {
  return {
    id: 'x',
    espacoId: 'e',
    grupoId: 'g',
    dia: '2026-12-01',
    estado: 'realizada',
    planejado: {},
    realizado: {},
    inicio: null,
    fim: null,
    excluida: false,
    criadaEm: 0,
    ...p,
  }
}

describe('valoresPadrao', () => {
  it('usa o padrão fixo e a última matéria usada', () => {
    const v = valoresPadrao(GRUPO, CAMPOS, [
      entrada({ dia: '2026-12-01', realizado: { materia: 'calc' } }),
      entrada({ dia: '2026-12-03', realizado: { materia: 'fis' } }),
      entrada({ dia: '2026-12-02', realizado: { materia: 'ing' } }),
    ])
    expect(v).toEqual({ tempo: 60, materia: 'fis' })
  })
})

describe('proximoBloco', () => {
  it('pega o primeiro bloco que ainda não terminou', () => {
    const a = entrada({ id: 'a', estado: 'planejada', inicio: 480, fim: 540 })
    const b = entrada({ id: 'b', estado: 'planejada', inicio: 840, fim: 900 })
    expect(proximoBloco([b, a], 600)?.id).toBe('b')
    expect(proximoBloco([b, a], 1000)?.id).toBe('a')
  })
})

describe('blocosSeguintes', () => {
  it('lista os blocos em aberto depois do próximo, em ordem', () => {
    const a = entrada({ id: 'a', estado: 'planejada', inicio: 480, fim: 540 })
    const b = entrada({ id: 'b', estado: 'planejada', inicio: 840, fim: 900 })
    const c = entrada({ id: 'c', estado: 'planejada', inicio: 960, fim: 1020 })
    const feito = entrada({ id: 'd', estado: 'realizada', inicio: 1000, fim: 1050 })
    expect(blocosSeguintes([c, feito, b, a], 600).map((e) => e.id)).toEqual(['c'])
    expect(blocosSeguintes([c, b], 0).map((e) => e.id)).toEqual(['c'])
    expect(blocosSeguintes([], 0)).toEqual([])
  })
})
