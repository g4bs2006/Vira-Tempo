import { describe, expect, it } from 'vitest'
import { agruparTarefas, tarefasDoDia, type Tarefa } from './tarefa'

function t(p: Partial<Tarefa>): Tarefa {
  return {
    id: Math.random().toString(),
    espacoId: 'e',
    titulo: 't',
    prazo: null,
    feitaEm: null,
    subitens: [],
    excluida: false,
    criadaEm: 0,
    ...p,
  }
}

const HOJE = '2026-12-06'

describe('agruparTarefas', () => {
  it('separa atrasadas, hoje, próximas, sem data e feitas', () => {
    const g = agruparTarefas(
      [
        t({ titulo: 'a', prazo: '2026-12-04' }),
        t({ titulo: 'h', prazo: HOJE }),
        t({ titulo: 'p', prazo: '2026-12-09' }),
        t({ titulo: 's' }),
        t({ titulo: 'f', prazo: '2026-12-01', feitaEm: '2026-12-02' }),
        t({ titulo: 'x', prazo: HOJE, excluida: true }),
      ],
      HOJE,
    )
    expect(g.atrasadas.map((x) => x.titulo)).toEqual(['a'])
    expect(g.hoje.map((x) => x.titulo)).toEqual(['h'])
    expect(g.proximas.map((x) => x.titulo)).toEqual(['p'])
    expect(g.semData.map((x) => x.titulo)).toEqual(['s'])
    expect(g.feitas.map((x) => x.titulo)).toEqual(['f'])
  })
})

describe('tarefasDoDia', () => {
  it('hoje inclui as atrasadas; outros dias não', () => {
    const lista = [t({ titulo: 'a', prazo: '2026-12-04' }), t({ titulo: 'h', prazo: HOJE })]
    expect(tarefasDoDia(lista, HOJE, HOJE).map((x) => x.titulo)).toEqual(['a', 'h'])
    expect(tarefasDoDia(lista, '2026-12-04', HOJE).map((x) => x.titulo)).toEqual(['a'])
  })
})
