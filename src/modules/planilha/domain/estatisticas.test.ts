import { describe, expect, it } from 'vitest'
import { criarDadosExemplo } from '../infrastructure/dados-exemplo'
import { revisaoDaSemana, serieDaMeta } from './estatisticas'

const HOJE = '2026-12-09' // quarta

describe('estatísticas', () => {
  const d = criarDadosExemplo(HOJE)
  const ler = d.metas.find((m) => m.periodoId === 'p-ferias' && m.nome === 'Ler')!
  const estudar = d.metas.find((m) => m.periodoId === 'p-ferias' && m.nome === 'Estudar')!

  it('série da meta: meta, feito, planejado e saldo por dia', () => {
    const s = serieDaMeta({ ...d, meta: ler, de: '2026-12-02', ate: HOJE, hoje: HOJE })
    expect(s.map((p) => p.inicio)).toEqual([
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
    ])
    // hoje: 12 feitas + 25 planejadas ainda em aberto (planejado conta o que teve plano)
    expect(s.at(-1)).toMatchObject({ feito: 12, planejado: 25, terminada: false })
    // o saldo nunca passa de zero numa meta "só dívida"
    expect(s.every((p) => p.saldo <= 0)).toBe(true)
  })

  it('metas que só valem em alguns dias têm pontos só nesses dias', () => {
    const s = serieDaMeta({ ...d, meta: estudar, de: '2026-12-06', ate: '2026-12-12', hoje: HOJE })
    expect(s.map((p) => p.inicio)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
    ])
  })

  it('revisão da semana: metas, totais por grupo, médias da ficha', () => {
    const r = revisaoDaSemana({ ...d, dia: HOJE, hoje: HOJE })
    expect(r.de).toBe('2026-12-06')
    const ler2 = r.metas.find((m) => m.meta.nome === 'Ler')!
    expect(ler2.ocorrencias).toBe(4) // dom a qua
    expect(r.metas.filter((m) => m.meta.nome === 'Ler')).toHaveLength(1)
    expect(r.grupos.find((g) => g.grupo.nome === 'Estudos')!.total).toBeGreaterThan(0)
    expect(r.fichas.find((f) => f.campo.nome === 'Qualidade')?.resumo).toMatchObject({
      tipo: 'avaliacao',
    })
  })
})
