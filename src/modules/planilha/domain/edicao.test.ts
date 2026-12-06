import { describe, expect, it } from 'vitest'
import { calcularSaldo } from './saldo'
import { adicionarOpcao, duplicarPeriodo, mudarAlvo, proximaCor, validarPeriodo } from './edicao'
import type { Meta, Periodo } from './tipos'

const META: Meta = {
  id: 'm',
  espacoId: 'e',
  periodoId: 'p',
  nome: 'Estudar',
  grupoId: 'g',
  campoId: 'c',
  agregacao: 'soma',
  alvos: [{ aPartirDe: '2026-01-01', valor: 240 }],
  frequencia: 'dia',
  diasDaSemana: [1, 2, 3, 4, 5],
  politica: { tipo: 'divida', tetoPorOcorrencia: 120 },
}

describe('mudarAlvo', () => {
  it('vale a partir do dia escolhido e não reescreve o passado', () => {
    const m = mudarAlvo(META, '2026-12-09', 180)
    expect(m.alvos).toEqual([
      { aPartirDe: '2026-01-01', valor: 240 },
      { aPartirDe: '2026-12-09', valor: 180 },
    ])
    // segunda (dia 7) fez 3h: ainda deve 1h da meta antiga
    const r = calcularSaldo({
      meta: m,
      desde: '2026-12-07',
      ate: '2026-12-09',
      hoje: '2026-12-09',
      feitoNoDia: (d) => (d === '2026-12-07' ? 180 : 240),
      folgas: new Set(),
    })
    expect(r[0]!.base).toBe(240)
    expect(r[2]!.base).toBe(180)
  })
  it('mudar de novo no mesmo dia substitui; voltar ao valor antigo desfaz', () => {
    const m = mudarAlvo(mudarAlvo(META, '2026-12-09', 180), '2026-12-09', 200)
    expect(m.alvos.at(-1)).toEqual({ aPartirDe: '2026-12-09', valor: 200 })
    expect(mudarAlvo(m, '2026-12-09', 240).alvos).toEqual(META.alvos)
  })
})

describe('opções de seleção', () => {
  it('cria com a próxima cor livre e não duplica pelo nome', () => {
    let n = 0
    const id = () => `o${++n}`
    const a = adicionarOpcao(
      { tipo: 'selecao', opcoes: [{ id: 'x', nome: 'Cálculo', cor: 'azul' }] },
      'Química',
      id,
    )!
    expect(a.opcao).toEqual({ id: 'o1', nome: 'Química', cor: 'verde' })
    const b = adicionarOpcao(a.config, ' química ', id)!
    expect(b.opcao.id).toBe('o1')
    expect(adicionarOpcao({ tipo: 'texto' }, 'x', id)).toBeNull()
    expect(proximaCor([])).toBe('azul')
  })
})

describe('períodos', () => {
  const PADRAO: Periodo = {
    id: 'pad',
    espacoId: 'e',
    nome: 'Padrão',
    padrao: true,
    inicio: null,
    fim: null,
    grupoIds: ['g'],
  }
  const FERIAS: Periodo = {
    id: 'f',
    espacoId: 'e',
    nome: 'Férias',
    padrao: false,
    inicio: '2026-12-15',
    fim: '2027-02-28',
    grupoIds: ['g'],
  }

  it('valida nome, datas e sobreposição', () => {
    const base = { id: 'n', padrao: false }
    expect(
      validarPeriodo([PADRAO, FERIAS], {
        ...base,
        nome: '',
        inicio: '2027-03-01',
        fim: '2027-06-30',
      }),
    ).toBe('sem-nome')
    expect(
      validarPeriodo([PADRAO, FERIAS], { ...base, nome: 'S', inicio: '2027-03-01', fim: null }),
    ).toBe('sem-datas')
    expect(
      validarPeriodo([PADRAO, FERIAS], {
        ...base,
        nome: 'S',
        inicio: '2027-03-01',
        fim: '2027-02-01',
      }),
    ).toBe('fim-antes')
    expect(
      validarPeriodo([PADRAO, FERIAS], {
        ...base,
        nome: 'S',
        inicio: '2027-02-20',
        fim: '2027-06-30',
      }),
    ).toEqual({ sobrepoe: 'Férias' })
    expect(
      validarPeriodo([PADRAO, FERIAS], {
        ...base,
        nome: 'Semestre',
        inicio: '2027-03-01',
        fim: '2027-06-30',
      }),
    ).toBeNull()
    // editar o próprio período não conta como sobreposição
    expect(validarPeriodo([PADRAO, FERIAS], { ...FERIAS, fim: '2027-03-10' })).toBeNull()
  })

  it('duplicar copia grupos e metas com o valor que vale no início', () => {
    let n = 0
    const r = duplicarPeriodo(
      PADRAO,
      [
        {
          ...META,
          periodoId: 'pad',
          alvos: [
            { aPartirDe: '2026-01-01', valor: 240 },
            { aPartirDe: '2026-12-01', valor: 180 },
          ],
        },
      ],
      { nome: ' Semestre ', inicio: '2027-03-01', fim: '2027-06-30' },
      () => `id${++n}`,
    )
    expect(r.periodo).toMatchObject({ id: 'id1', nome: 'Semestre', padrao: false, grupoIds: ['g'] })
    expect(r.metas).toEqual([
      expect.objectContaining({
        id: 'id2',
        periodoId: 'id1',
        alvos: [{ aPartirDe: '2027-03-01', valor: 180 }],
      }),
    ])
  })
})
