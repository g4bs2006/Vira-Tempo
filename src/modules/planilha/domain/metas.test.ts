import { describe, expect, it } from 'vitest'
import { feitoNoDia, inicioDaContagem, periodoDoDia, progressoDasMetas } from './metas'
import type { Entrada, Meta, Periodo } from './tipos'

const PADRAO: Periodo = {
  id: 'pad',
  espacoId: 'e',
  nome: 'Padrão',
  padrao: true,
  inicio: null,
  fim: null,
  grupoIds: [],
}
const FERIAS: Periodo = {
  id: 'fer',
  espacoId: 'e',
  nome: 'Férias',
  padrao: false,
  inicio: '2026-12-01',
  fim: '2026-12-20',
  grupoIds: [],
}

function entrada(p: Partial<Entrada>): Entrada {
  return {
    id: Math.random().toString(),
    espacoId: 'e',
    grupoId: 'estudos',
    dia: '2026-12-07',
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

const META: Meta = {
  id: 'm',
  espacoId: 'e',
  periodoId: 'fer',
  nome: 'Estudos',
  grupoId: 'estudos',
  campoId: 'tempo',
  agregacao: 'soma',
  alvos: [{ aPartirDe: '2026-01-01', valor: 240 }],
  frequencia: 'dia',
  diasDaSemana: [1, 2, 3, 4, 5],
  politica: { tipo: 'divida', tetoPorOcorrencia: 120 },
}

describe('períodos', () => {
  it('o período nomeado vence o padrão', () => {
    expect(periodoDoDia([PADRAO, FERIAS], '2026-12-05')?.id).toBe('fer')
    expect(periodoDoDia([PADRAO, FERIAS], '2026-12-25')?.id).toBe('pad')
  })
  it('no padrão, a contagem recomeça depois de um período nomeado', () => {
    expect(inicioDaContagem([PADRAO, FERIAS], PADRAO, '2026-12-25', '2026-01-01')).toBe(
      '2026-12-21',
    )
    expect(inicioDaContagem([PADRAO, FERIAS], FERIAS, '2026-12-05', '2026-01-01')).toBe(
      '2026-12-01',
    )
  })
})

describe('feitoNoDia', () => {
  it('soma só entradas realizadas, não excluídas, do grupo', () => {
    const es = [
      entrada({ realizado: { tempo: 60 } }),
      entrada({ realizado: { tempo: 30 }, excluida: true }),
      entrada({ estado: 'planejada', planejado: { tempo: 90 } }),
      entrada({ grupoId: 'outro', realizado: { tempo: 50 } }),
    ]
    expect(feitoNoDia(META, es, '2026-12-07')).toBe(60)
  })
  it('aplica o filtro da meta', () => {
    const m = { ...META, filtro: { campoId: 'materia', opcaoId: 'calc' } }
    const es = [
      entrada({ realizado: { tempo: 60, materia: 'calc' } }),
      entrada({ realizado: { tempo: 30, materia: 'fis' } }),
    ]
    expect(feitoNoDia(m, es, '2026-12-07')).toBe(60)
  })
})

describe('progressoDasMetas', () => {
  it('mostra a meta do dia com a dívida de ontem', () => {
    const r = progressoDasMetas({
      metas: [META],
      periodos: [PADRAO, { ...FERIAS, inicio: '2026-12-07' }],
      entradas: [
        entrada({ dia: '2026-12-07', realizado: { tempo: 180 } }),
        entrada({ dia: '2026-12-08', realizado: { tempo: 60 } }),
      ],
      folgas: [],
      dia: '2026-12-08',
      hoje: '2026-12-08',
      inicioDoHistorico: '2026-12-01',
    })
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({
      divida: 60,
      atingida: false,
      ocorrencia: { metaDoDia: 300, feito: 60 },
    })
    expect(r[0]!.fracao).toBeCloseTo(0.2)
  })
  it('meta que não vale no dia não aparece', () => {
    const r = progressoDasMetas({
      metas: [META],
      periodos: [PADRAO, FERIAS],
      entradas: [],
      folgas: [],
      dia: '2026-12-06',
      hoje: '2026-12-06',
      inicioDoHistorico: '2026-12-01',
    })
    expect(r).toHaveLength(0)
  })
})

describe('progressoDasMetas com limite (decisão 0014)', () => {
  const ZERO: Meta = {
    ...META,
    sentido: 'maximo',
    alvos: [{ aPartirDe: '2026-01-01', valor: 0 }],
    diasDaSemana: [0, 1, 2, 3, 4, 5, 6],
    politica: { tipo: 'sem' },
  }
  const base = {
    periodos: [PADRAO, FERIAS],
    folgas: [],
    dia: '2026-12-10',
    hoje: '2026-12-10',
    inicioDoHistorico: '2026-12-01',
  }

  it('conta os dias limpos seguidos e dá a meta como cumprida enquanto não passar', () => {
    const r = progressoDasMetas({
      ...base,
      metas: [ZERO],
      entradas: [entrada({ dia: '2026-12-06', realizado: { tempo: 1 } })],
    })
    expect(r[0]).toMatchObject({ atingida: true, estourou: false, sequencia: 3, divida: 0 })
  })

  it('passar do limite hoje estoura e zera a fração para cheia', () => {
    const r = progressoDasMetas({
      ...base,
      metas: [ZERO],
      entradas: [entrada({ dia: '2026-12-10', realizado: { tempo: 2 } })],
    })
    expect(r[0]).toMatchObject({ atingida: false, estourou: true })
    expect(r[0]!.fracao).toBe(1)
  })

  it('o que passou ontem aparece como dívida que reduz o limite de hoje', () => {
    const r = progressoDasMetas({
      ...base,
      metas: [
        {
          ...ZERO,
          alvos: [{ aPartirDe: '2026-01-01', valor: 100 }],
          politica: { tipo: 'divida' },
        },
      ],
      entradas: [entrada({ dia: '2026-12-09', realizado: { tempo: 130 } })],
    })
    expect(r[0]).toMatchObject({ divida: 30, sequencia: 0, ocorrencia: { metaDoDia: 70 } })
  })
})
