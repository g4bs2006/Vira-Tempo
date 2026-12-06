import { describe, expect, it } from 'vitest'
import { buscarReceitas, receitaEmBranco, RECEITAS } from './receitas'

describe('receitas', () => {
  it('cobrem as do plano (seção 6) com as metas sugeridas', () => {
    const porId = Object.fromEntries(RECEITAS.map((r) => [r.id, r]))
    expect(porId.estudos!.meta).toMatchObject({
      valor: 240,
      diasDaSemana: [1, 2, 3, 4, 5],
      politica: { tipo: 'divida' },
    })
    expect(porId.treino!.meta).toMatchObject({ valor: 3, frequencia: 'semana' })
    expect(porId.leitura!.meta).toMatchObject({ valor: 30 })
    expect(porId.dieta!.meta).toMatchObject({ valor: 6, frequencia: 'semana' })
    expect(porId.agua!.meta).toMatchObject({ valor: 8 })
    expect(porId.sono!.meta).toBeUndefined()
    // trabalho: 40h por semana em banco de horas
    expect(porId.trabalho!.meta).toMatchObject({
      valor: 2400,
      frequencia: 'semana',
      politica: { tipo: 'banco' },
    })
  })

  it('o assistente acha pela língua do usuário, sem internet', () => {
    expect(buscarReceitas('quero ler mais livros')[0]?.id).toBe('leitura')
    expect(buscarReceitas('academia')[0]?.id).toBe('treino')
    expect(buscarReceitas('praticar violão')[0]?.id).toBe('musica')
    expect(buscarReceitas('beber agua')[0]?.id).toBe('agua')
    expect(buscarReceitas('blocos de trabalho')[0]?.id).toBe('trabalho')
    expect(buscarReceitas('freela')[0]?.id).toBe('trabalho')
    expect(buscarReceitas('xyz')).toEqual([])
  })

  it('texto livre vira um grupo em branco com Tempo', () => {
    const r = receitaEmBranco('quero acompanhar tricô')
    expect(r.nome).toBe('Tricô')
    expect(r.campos[0]?.config.tipo).toBe('duracao')
  })
})
