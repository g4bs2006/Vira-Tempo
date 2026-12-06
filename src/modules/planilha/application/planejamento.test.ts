import { describe, expect, it } from 'vitest'
import { criarRepositoriosPlanilhaExemplo } from '../infrastructure/repositorio-exemplo'
import { lerDia } from './casos'
import {
  aplicarModelo,
  desfazerModelo,
  lerCobertura,
  moverBloco,
  salvarComoModelo,
} from './planejamento'

const HOJE = '2026-12-09' // quarta

describe('planejamento', () => {
  it('salvar o dia como modelo e aplicar em outro dia, com Desfazer', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const m = (await salvarComoModelo(r, { nome: 'Quarta de estudo', tipo: 'dia', dia: HOJE }))!
    expect(m.blocos.length).toBeGreaterThan(0)
    const alvo = '2026-12-20'
    const antes = (await lerDia(r, alvo)).entradas.length
    const ids = await aplicarModelo(r, m, alvo, HOJE)
    expect((await lerDia(r, alvo)).entradas.length).toBe(antes + m.blocos.length)
    await desfazerModelo(r, ids)
    expect((await lerDia(r, alvo)).entradas.length).toBe(antes)
  })

  it('mover um bloco mantém a duração', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const bloco = (await lerDia(r, HOJE)).entradas.find(
      (e) => e.estado === 'planejada' && e.inicio != null,
    )!
    const dur = bloco.fim! - bloco.inicio!
    await moverBloco(r, bloco.id, { dia: '2026-12-10', inicio: 7 * 60 })
    const movido = (await lerDia(r, '2026-12-10')).entradas.find((e) => e.id === bloco.id)!
    expect(movido).toMatchObject({ inicio: 420, fim: 420 + dur })
  })

  it('cobertura: avisa quando os blocos não cobrem a meta do dia', async () => {
    const r = criarRepositoriosPlanilhaExemplo(HOJE)
    const { porDia } = await lerCobertura(r, ['2026-12-12'], HOJE) // sábado: só leitura (30) planejada
    expect(porDia.get('2026-12-12')).toEqual([])
    const domingo = (await lerCobertura(r, ['2026-12-20'], HOJE)).porDia.get('2026-12-20')!
    // dia sem nada planejado: a leitura não está coberta
    expect(domingo.find((c) => c.meta.nome === 'Ler')).toMatchObject({ planejado: 0, falta: 30 })
  })
})
