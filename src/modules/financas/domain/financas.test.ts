import { describe, expect, it } from 'vitest'
import type { Campo, Entrada, Grupo } from '@/modules/planilha'
import {
  acharEstruturas,
  formatarReais,
  formatarReaisCurto,
  formatarSaldo,
  lerMovimentos,
  lerParcela,
  limitesDoMes,
  parcelasEmAberto,
  projetar,
  resumirMes,
  somarMesesAoMes,
} from './financas'

const grupo = (id: string, nome: string, campoIds: string[]): Grupo => ({
  id,
  espacoId: 'e',
  nome,
  icone: 'dinheiro',
  tipo: 'repetivel',
  campoIds,
})
const campo = (id: string, grupoId: string, nome: string, config: Campo['config']): Campo => ({
  id,
  espacoId: 'e',
  grupoId,
  nome,
  config,
  obrigatorio: false,
})

const GRUPOS = [
  grupo('estudos', 'Estudos', ['min']),
  grupo('gastos', 'Gastos', ['gv', 'gc', 'go']),
  grupo('receitas', 'Receitas', ['rv', 'rc', 'ro']),
]
const CAMPOS = [
  campo('min', 'estudos', 'Tempo', { tipo: 'duracao' }),
  campo('gv', 'gastos', 'Valor', { tipo: 'numero', unidade: 'R$', casas: 2 }),
  campo('gc', 'gastos', 'Categoria', {
    tipo: 'selecao',
    opcoes: [
      { id: 'comida', nome: 'Comida', cor: 'laranja' },
      { id: 'outros', nome: 'Outros', cor: 'cinza' },
    ],
  }),
  campo('go', 'gastos', 'Onde', { tipo: 'texto' }),
  campo('rv', 'receitas', 'Valor', { tipo: 'numero', unidade: 'R$' }),
  campo('rc', 'receitas', 'Categoria', {
    tipo: 'selecao',
    opcoes: [{ id: 'sal', nome: 'Salário', cor: 'verde' }],
  }),
  campo('ro', 'receitas', 'Origem', { tipo: 'texto' }),
]

let n = 0
function entrada(
  grupoId: string,
  dia: string,
  estado: Entrada['estado'],
  valores: Record<string, string | number>,
): Entrada {
  const vals = Object.fromEntries(
    Object.entries(valores).map(([k, v]) => [`${grupoId === 'gastos' ? 'g' : 'r'}${k}`, v]),
  )
  return {
    id: `x${n++}`,
    espacoId: 'e',
    grupoId,
    dia,
    estado,
    planejado: estado === 'planejada' ? vals : {},
    realizado: estado === 'planejada' ? {} : vals,
    inicio: null,
    fim: null,
    excluida: false,
    criadaEm: 0,
  }
}

const ENTRADAS = [
  entrada('gastos', '2027-01-03', 'realizada', { v: 40, c: 'comida', o: '99Food' }),
  entrada('gastos', '2027-01-05', 'realizada', { v: 10.1, c: 'comida', o: 'Padaria' }),
  entrada('gastos', '2027-01-05', 'naofeita', { v: 999, c: 'comida' }),
  entrada('gastos', '2027-01-10', 'planejada', { v: 400, c: 'outros', o: 'Armário - Parcela 1/3' }),
  entrada('gastos', '2027-02-10', 'planejada', { v: 400, c: 'outros', o: 'Armário - Parcela 2/3' }),
  entrada('gastos', '2027-03-10', 'planejada', { v: 400, c: 'outros', o: 'Armário - Parcela 3/3' }),
  entrada('receitas', '2027-01-08', 'planejada', { v: 2500, c: 'sal', o: '5º dia útil' }),
  entrada('receitas', '2027-02-05', 'planejada', { v: 3500, c: 'sal' }),
]

describe('acharEstruturas', () => {
  it('acha Gastos e Receitas com valor, categoria e descrição', () => {
    const e = acharEstruturas(GRUPOS, CAMPOS)
    expect(e.gastos?.grupo.id).toBe('gastos')
    expect(e.gastos?.valor.id).toBe('gv')
    expect(e.gastos?.categoria?.id).toBe('gc')
    expect(e.gastos?.descricao?.id).toBe('go')
    expect(e.receitas?.grupo.id).toBe('receitas')
  })

  it('sem grupo chamado Gastos, vale o que tem R$ (e não o de receitas)', () => {
    const outros = [grupo('r', 'Receitas', ['rv']), grupo('d', 'Dinheiro', ['dv'])]
    const cs = [
      campo('rv', 'r', 'Valor', { tipo: 'numero', unidade: 'R$' }),
      campo('dv', 'd', 'Quanto', { tipo: 'numero', unidade: 'R$' }),
    ]
    const e = acharEstruturas(outros, cs)
    expect(e.gastos?.grupo.id).toBe('d')
    expect(e.receitas?.grupo.id).toBe('r')
  })
})

describe('lerParcela', () => {
  it('lê "X - Parcela 2/4" e variações', () => {
    expect(lerParcela('Autoescola - Parcela 2/4')).toEqual({ base: 'Autoescola', atual: 2, total: 4 })
    expect(lerParcela('Amazon (parcela 4 de 5)')).toEqual({ base: 'Amazon', atual: 4, total: 5 })
    expect(lerParcela('Padaria')).toBeNull()
    expect(lerParcela('X - Parcela 5/4')).toBeNull()
  })
})

describe('resumirMes', () => {
  const movs = lerMovimentos(ENTRADAS, acharEstruturas(GRUPOS, CAMPOS))

  it('ignora entradas não feitas', () => {
    expect(movs.some((m) => m.valor === 999)).toBe(false)
  })

  it('separa feito e planejado e calcula os saldos', () => {
    const r = resumirMes(movs, '2027-01', '2027-01-06')
    expect(r.gastosFeitos).toBe(50.1)
    expect(r.gastosPlanejados).toBe(400)
    expect(r.receitasRecebidas).toBe(0)
    expect(r.receitasEsperadas).toBe(2500)
    expect(r.saldoAteAgora).toBe(-50.1)
    expect(r.saldoPrevisto).toBe(2049.9)
    expect(r.diasContados).toBe(6)
    expect(r.mediaPorDia).toBe(8.35)
    expect(r.maiorGasto?.valor).toBe(40)
    expect(r.atrasados).toBe(0)
  })

  it('agrupa por categoria, do maior para o menor', () => {
    const r = resumirMes(movs, '2027-01', '2027-01-06')
    expect(r.porCategoria.map((c) => [c.nome, c.feito, c.planejado])).toEqual([
      ['Outros', 0, 400],
      ['Comida', 50.1, 0],
    ])
    expect(r.porCategoria[0]!.parte).toBeCloseTo(400 / 450.1)
  })

  it('conta planejados que passaram do dia', () => {
    expect(resumirMes(movs, '2027-01', '2027-01-20').atrasados).toBe(2)
  })
})

describe('projetar', () => {
  it('soma receitas e gastos por mês e acumula o saldo', () => {
    const movs = lerMovimentos(ENTRADAS, acharEstruturas(GRUPOS, CAMPOS))
    const p = projetar(movs, '2027-01', 3)
    expect(p.map((m) => [m.mes, m.receitas, m.gastos, m.saldo, m.acumulado])).toEqual([
      ['2027-01', 2500, 450.1, 2049.9, 2049.9],
      ['2027-02', 3500, 400, 3100, 5149.9],
      ['2027-03', 0, 400, -400, 4749.9],
    ])
  })
})

describe('parcelasEmAberto', () => {
  it('junta as parcelas planejadas da mesma compra', () => {
    const movs = lerMovimentos(ENTRADAS, acharEstruturas(GRUPOS, CAMPOS))
    const [armario] = parcelasEmAberto(movs)
    expect(armario).toMatchObject({
      nome: 'Armário',
      total: 3,
      pagas: 0,
      restantes: 3,
      valorRestante: 1200,
      proxima: '2027-01-10',
      ultima: '2027-03-10',
    })
  })
})

describe('meses e texto', () => {
  it('limites e soma de meses', () => {
    expect(limitesDoMes('2027-02')).toEqual({ de: '2027-02-01', ate: '2027-02-28' })
    expect(somarMesesAoMes('2026-12', 1)).toBe('2027-01')
    expect(somarMesesAoMes('2027-01', -1)).toBe('2026-12')
  })

  it('formata reais', () => {
    expect(formatarReais(1234.5)).toBe('R$ 1.234,50')
    expect(formatarSaldo(-10)).toBe('−R$ 10,00')
    expect(formatarSaldo(10)).toBe('+R$ 10,00')
    expect(formatarReaisCurto(3500)).toBe('R$ 3,5 mil')
    expect(formatarReaisCurto(-250)).toBe('−R$ 250')
  })
})
