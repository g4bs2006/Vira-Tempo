import { describe, expect, it } from 'vitest'
import { feitoNoDia, folgasDaMeta } from './metas'
import type { Entrada, Folga, Meta } from './tipos'

const meta = (pessoaId?: string): Meta => ({
  id: 'm',
  espacoId: 'e',
  periodoId: 'p',
  nome: 'Estudar',
  grupoId: 'g',
  campoId: 'tempo',
  agregacao: 'soma',
  alvos: [{ aPartirDe: '2026-01-01', valor: 240 }],
  frequencia: 'dia',
  diasDaSemana: [0, 1, 2, 3, 4, 5, 6],
  politica: { tipo: 'sem' },
  ...(pessoaId ? { pessoaId } : {}),
})
const entrada = (autorId: string | undefined, minutos: number): Entrada => ({
  id: `${autorId}-${minutos}`,
  espacoId: 'e',
  grupoId: 'g',
  dia: '2026-12-07',
  estado: 'realizada',
  planejado: {},
  realizado: { tempo: minutos },
  inicio: null,
  fim: null,
  excluida: false,
  criadaEm: 0,
  ...(autorId ? { autorId } : {}),
})

describe('metas por pessoa (decisão 0013)', () => {
  const entradas = [
    entrada('ana', 60),
    entrada('bruno', 90),
    entrada('bruno', 30),
    entrada(undefined, 15),
  ]
  it('meta da turma conta todo mundo', () => {
    expect(feitoNoDia(meta(), entradas, '2026-12-07')).toBe(195)
  })
  it('meta de uma pessoa conta só o que ela fez (e o que não tem autor)', () => {
    expect(feitoNoDia(meta('bruno'), entradas, '2026-12-07')).toBe(135)
    expect(feitoNoDia(meta('ana'), entradas, '2026-12-07')).toBe(75)
  })
  it('folga: a da turma vale para todos; a de uma pessoa, só para as metas dela', () => {
    const folgas: Folga[] = [
      { id: '1', espacoId: 'e', dia: '2026-12-07' },
      { id: '2', espacoId: 'e', dia: '2026-12-08', pessoaId: 'bruno' },
    ]
    expect([...folgasDaMeta(meta(), folgas)]).toEqual(['2026-12-07'])
    expect([...folgasDaMeta(meta('bruno'), folgas)].sort()).toEqual(['2026-12-07', '2026-12-08'])
    expect([...folgasDaMeta(meta('ana'), folgas)]).toEqual(['2026-12-07'])
  })
})
