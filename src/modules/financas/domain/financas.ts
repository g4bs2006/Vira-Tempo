import type { Campo, Entrada, Grupo, Opcao } from '@/modules/planilha'
import type { CorOpcao } from '@/shared/lib/cores'
import { somarDias, somarMeses, type Dia } from '@/shared/lib/datas'
import { formatarNumero } from '@/shared/lib/numero'

/**
 * Finanças (decisão 0018): lê os grupos Gastos e Receitas como movimentos de
 * dinheiro. Nada é guardado: tudo é calculado das entradas (decisão 0002).
 */

/** Mês no formato `AAAA-MM`. */
export type Mes = string

export interface EstruturaFinanceira {
  grupo: Grupo
  valor: Campo
  categoria: Campo | null
  descricao: Campo | null
}

export interface EstruturasFinanceiras {
  gastos: EstruturaFinanceira | null
  receitas: EstruturaFinanceira | null
}

export interface Parcela {
  /** O nome sem o " - Parcela 2/4". */
  base: string
  atual: number
  total: number
}

export interface Movimento {
  id: string
  dia: Dia
  tipo: 'gasto' | 'receita'
  planejado: boolean
  valor: number
  categoria: Opcao | null
  descricao: string | null
  parcela: Parcela | null
}

export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function camposDoGrupo(g: Grupo, porId: Map<string, Campo>): Campo[] {
  return g.campoIds.map((id) => porId.get(id)).filter((c): c is Campo => !!c)
}

const temReais = (cs: Campo[]) =>
  cs.some((c) => c.config.tipo === 'numero' && c.config.unidade === 'R$')

function estruturaDe(grupo: Grupo, campos: Campo[]): EstruturaFinanceira | null {
  const numeros = campos.filter((c) => c.config.tipo === 'numero')
  const valor =
    numeros.find((c) => c.config.tipo === 'numero' && c.config.unidade === 'R$') ??
    numeros.find((c) => normalizar(c.nome) === 'valor') ??
    numeros[0]
  if (!valor) return null
  return {
    grupo,
    valor,
    categoria: campos.find((c) => c.config.tipo === 'selecao') ?? null,
    descricao: campos.find((c) => c.config.tipo === 'texto') ?? null,
  }
}

/**
 * O grupo de gastos (o chamado "Gastos" ou, sem ele, o que tem valor em R$) e
 * o de receitas (o que começa com "Receita"). Mesma regra do servidor MCP.
 */
export function acharEstruturas(grupos: Grupo[], campos: Campo[]): EstruturasFinanceiras {
  const porId = new Map(campos.map((c) => [c.id, c]))
  const ehReceita = (g: Grupo) => normalizar(g.nome).startsWith('receita')
  const gastos =
    grupos.find((g) => normalizar(g.nome) === 'gastos') ??
    grupos.find((g) => !ehReceita(g) && temReais(camposDoGrupo(g, porId))) ??
    null
  const receitas = grupos.find((g) => g !== gastos && ehReceita(g)) ?? null
  const montar = (g: Grupo | null) => (g ? estruturaDe(g, camposDoGrupo(g, porId)) : null)
  return { gastos: montar(gastos), receitas: montar(receitas) }
}

const PADRAO_PARCELA = /^(.*?)[\s\-–—:,(]*parcela\s*(\d+)\s*(?:\/|de)\s*(\d+)\)?\s*$/i

/** "Armário - Parcela 2/5" → { base: "Armário", atual: 2, total: 5 }. */
export function lerParcela(descricao: string | null): Parcela | null {
  if (!descricao) return null
  const m = PADRAO_PARCELA.exec(descricao.trim())
  if (!m) return null
  const atual = Number(m[2])
  const total = Number(m[3])
  if (!atual || !total || atual > total) return null
  return { base: m[1]!.trim() || descricao.trim(), atual, total }
}

/** Uma entrada como movimento; sem valor, ou marcada como não feita, fica de fora. */
export function paraMovimento(
  e: Entrada,
  est: EstruturaFinanceira,
  tipo: Movimento['tipo'],
): Movimento | null {
  if (e.excluida || e.estado === 'naofeita' || e.grupoId !== est.grupo.id) return null
  const planejado = e.estado === 'planejada'
  // o plano guarda o que se espera; se faltar algo, vale o que já foi preenchido
  const vals = {
    ...(planejado ? {} : e.planejado),
    ...e.realizado,
    ...(planejado ? e.planejado : {}),
  }
  const bruto = vals[est.valor.id]
  if (bruto === null || bruto === undefined || bruto === '') return null
  const valor = typeof bruto === 'number' ? bruto : Number(bruto)
  if (!Number.isFinite(valor)) return null
  const opcaoId = est.categoria ? vals[est.categoria.id] : null
  const categoria =
    est.categoria?.config.tipo === 'selecao' && typeof opcaoId === 'string'
      ? (est.categoria.config.opcoes.find((o) => o.id === opcaoId) ?? null)
      : null
  const desc = est.descricao ? vals[est.descricao.id] : null
  const descricao = typeof desc === 'string' && desc.trim() ? desc.trim() : null
  return {
    id: e.id,
    dia: e.dia,
    tipo,
    planejado,
    valor,
    categoria,
    descricao,
    parcela: tipo === 'gasto' ? lerParcela(descricao) : null,
  }
}

export function lerMovimentos(entradas: Entrada[], est: EstruturasFinanceiras): Movimento[] {
  const lista: Movimento[] = []
  for (const e of entradas) {
    const m =
      (est.gastos && e.grupoId === est.gastos.grupo.id
        ? paraMovimento(e, est.gastos, 'gasto')
        : null) ??
      (est.receitas && e.grupoId === est.receitas.grupo.id
        ? paraMovimento(e, est.receitas, 'receita')
        : null)
    if (m) lista.push(m)
  }
  return lista.sort((a, b) => (a.dia === b.dia ? b.valor - a.valor : a.dia < b.dia ? -1 : 1))
}

// ——— meses ———

export function mesDoDia(dia: Dia): Mes {
  return dia.slice(0, 7)
}

export function somarMesesAoMes(mes: Mes, n: number): Mes {
  return somarMeses(`${mes}-01`, n).slice(0, 7)
}

export function limitesDoMes(mes: Mes): { de: Dia; ate: Dia } {
  const de = `${mes}-01`
  return { de, ate: somarDias(somarMeses(de, 1), -1) }
}

export function ehMes(texto: string | undefined): texto is Mes {
  return !!texto && /^\d{4}-(0[1-9]|1[0-2])$/.test(texto)
}

/** Soma em centavos, para não acumular erro de ponto flutuante. */
export function somar(valores: number[]): number {
  return Math.round(valores.reduce((s, v) => s + Math.round(v * 100), 0)) / 100
}

const soma = (l: Movimento[]) => somar(l.map((m) => m.valor))

// ——— resumo de um mês ———

export interface CategoriaDoMes {
  chave: string
  nome: string
  cor: CorOpcao | null
  feito: number
  planejado: number
  total: number
  /** Parte do total de gastos do mês, de 0 a 1. */
  parte: number
  quantidade: number
}

export interface ResumoDoMes {
  mes: Mes
  receitasRecebidas: number
  receitasEsperadas: number
  receitas: number
  gastosFeitos: number
  gastosPlanejados: number
  gastos: number
  saldoAteAgora: number
  saldoPrevisto: number
  /** Dias do mês que já passaram (o mês corrente conta até hoje). */
  diasContados: number
  mediaPorDia: number | null
  maiorGasto: Movimento | null
  porCategoria: CategoriaDoMes[]
  /** Planejados que já passaram do dia e não foram marcados como feitos. */
  atrasados: number
  movimentos: Movimento[]
}

export function resumirMes(todos: Movimento[], mes: Mes, hoje: Dia): ResumoDoMes {
  const movimentos = todos.filter((m) => mesDoDia(m.dia) === mes)
  const gastos = movimentos.filter((m) => m.tipo === 'gasto')
  const receitas = movimentos.filter((m) => m.tipo === 'receita')
  const gastosFeitos = soma(gastos.filter((m) => !m.planejado))
  const gastosPlanejados = soma(gastos.filter((m) => m.planejado))
  const receitasRecebidas = soma(receitas.filter((m) => !m.planejado))
  const receitasEsperadas = soma(receitas.filter((m) => m.planejado))
  const totalGastos = somar([gastosFeitos, gastosPlanejados])

  const cats = new Map<string, CategoriaDoMes>()
  for (const g of gastos) {
    const chave = g.categoria?.id ?? '—'
    const c = cats.get(chave) ?? {
      chave,
      nome: g.categoria?.nome ?? 'Sem categoria',
      cor: g.categoria?.cor ?? null,
      feito: 0,
      planejado: 0,
      total: 0,
      parte: 0,
      quantidade: 0,
    }
    if (g.planejado) c.planejado = somar([c.planejado, g.valor])
    else c.feito = somar([c.feito, g.valor])
    c.total = somar([c.feito, c.planejado])
    c.quantidade++
    cats.set(chave, c)
  }
  const porCategoria = [...cats.values()]
    .map((c) => ({ ...c, parte: totalGastos ? c.total / totalGastos : 0 }))
    .sort((a, b) => b.total - a.total)

  const { de, ate } = limitesDoMes(mes)
  const fim = hoje < de ? null : hoje > ate ? ate : hoje
  const diasContados = fim ? Number(fim.slice(8, 10)) : 0
  const feitos = gastos.filter((m) => !m.planejado)
  const maiorGasto = feitos.reduce<Movimento | null>(
    (maior, m) => (!maior || m.valor > maior.valor ? m : maior),
    null,
  )
  return {
    mes,
    receitasRecebidas,
    receitasEsperadas,
    receitas: somar([receitasRecebidas, receitasEsperadas]),
    gastosFeitos,
    gastosPlanejados,
    gastos: totalGastos,
    saldoAteAgora: somar([receitasRecebidas, -gastosFeitos]),
    saldoPrevisto: somar([receitasRecebidas, receitasEsperadas, -gastosFeitos, -gastosPlanejados]),
    diasContados,
    mediaPorDia: diasContados ? Math.round((gastosFeitos / diasContados) * 100) / 100 : null,
    maiorGasto,
    porCategoria,
    atrasados: movimentos.filter((m) => m.planejado && m.dia < hoje).length,
    movimentos,
  }
}

// ——— os próximos meses ———

export interface MesProjetado {
  mes: Mes
  receitas: number
  receitasRecebidas: number
  gastos: number
  gastosFeitos: number
  saldo: number
  /** Soma dos saldos desde o primeiro mês da projeção. */
  acumulado: number
}

export function projetar(todos: Movimento[], inicio: Mes, quantos: number): MesProjetado[] {
  const meses: MesProjetado[] = []
  let acumulado = 0
  for (let i = 0; i < quantos; i++) {
    const mes = somarMesesAoMes(inicio, i)
    const doMes = todos.filter((m) => mesDoDia(m.dia) === mes)
    const r = doMes.filter((m) => m.tipo === 'receita')
    const g = doMes.filter((m) => m.tipo === 'gasto')
    const receitas = soma(r)
    const gastos = soma(g)
    const saldo = somar([receitas, -gastos])
    acumulado = somar([acumulado, saldo])
    meses.push({
      mes,
      receitas,
      receitasRecebidas: soma(r.filter((m) => !m.planejado)),
      gastos,
      gastosFeitos: soma(g.filter((m) => !m.planejado)),
      saldo,
      acumulado,
    })
  }
  return meses
}

// ——— parcelas ———

export interface CompraParcelada {
  chave: string
  nome: string
  categoria: Opcao | null
  total: number
  /** Parcelas já feitas (pela numeração da próxima em aberto). */
  pagas: number
  restantes: number
  valorRestante: number
  valorDaParcela: number
  proxima: Dia
  ultima: Dia
}

/** Compras parceladas com parcelas ainda planejadas. */
export function parcelasEmAberto(todos: Movimento[]): CompraParcelada[] {
  const grupos = new Map<string, Movimento[]>()
  for (const m of todos) {
    if (m.tipo !== 'gasto' || !m.planejado || !m.parcela) continue
    const chave = `${normalizar(m.parcela.base)}:${m.parcela.total}`
    grupos.set(chave, [...(grupos.get(chave) ?? []), m])
  }
  return [...grupos.entries()]
    .map(([chave, lista]) => {
      const ordem = [...lista].sort((a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0))
      const primeira = ordem[0]!
      const ultima = ordem.at(-1)!
      const p = primeira.parcela!
      return {
        chave,
        nome: p.base,
        categoria: primeira.categoria,
        total: p.total,
        pagas: Math.max(0, p.atual - 1),
        restantes: ordem.length,
        valorRestante: soma(ordem),
        valorDaParcela: primeira.valor,
        proxima: primeira.dia,
        ultima: ultima.dia,
      }
    })
    .sort((a, b) => (a.ultima < b.ultima ? 1 : a.ultima > b.ultima ? -1 : 0))
}

// ——— texto ———

const REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatarReais(valor: number): string {
  return REAIS.format(Math.abs(valor) < 0.005 ? 0 : valor).replace(/\u00a0/g, ' ')
}

/** Para eixos e rótulos apertados: "R$ 3,5 mil". */
export function formatarReaisCurto(valor: number): string {
  const a = Math.abs(valor)
  const sinal = valor < 0 ? '−' : ''
  if (a >= 1000) return `${sinal}R$ ${formatarNumero(a / 1000, a >= 10_000 ? 0 : 1)} mil`
  return `${sinal}R$ ${formatarNumero(a, 0)}`
}

/** Com sinal: "+R$ 10,00" ou "−R$ 10,00". */
export function formatarSaldo(valor: number): string {
  if (Math.abs(valor) < 0.005) return formatarReais(0)
  return `${valor < 0 ? '−' : '+'}${formatarReais(Math.abs(valor))}`
}
