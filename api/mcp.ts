// Servidor MCP do Vira-Tempo (decisão 0017): deixa o Claude ler e mexer no app
// todo (planilhas, gastos, tarefas, agenda e metas) do espaço pessoal. Função
// da Vercel (Edge), no mesmo deploy do app, em /api/mcp. Fala o transporte
// Streamable HTTP do MCP sem estado: cada POST traz uma mensagem JSON-RPC e
// volta uma resposta JSON.
//
// Segurança:
// - O endpoint só responde a quem mandar o segredo VIRA_TEMPO_MCP_TOKEN, no
//   cabeçalho `Authorization: Bearer <token>` ou em `?chave=<token>` na URL
//   (o conector personalizado do Claude pede só a URL).
// - Os dados são lidos e gravados como o próprio usuário: o servidor entra no
//   Supabase com VIRA_TEMPO_EMAIL e VIRA_TEMPO_SENHA e usa o token dessa sessão,
//   então o RLS do schema vira_tempo continua valendo. Nenhuma chave de serviço.
// - Nada de segredo no código: tudo vem das variáveis de ambiente da Vercel.

export const config = { runtime: 'edge' }

const VERSOES_DO_PROTOCOLO = ['2025-06-18', '2025-03-26', '2024-11-05']
const FUSO = 'America/Sao_Paulo'

// A URL e a chave publicável são as mesmas do app (src/shared/infra/supabase.ts):
// públicas por natureza; quem protege os dados é o RLS.
const URL_PADRAO = 'https://aycoiszeubfwdtemeldj.supabase.co'
const CHAVE_PADRAO = 'sb_publishable_gcERqYNd_vI0-qzmw9Cqig_RSDusmOv'

type Json = null | boolean | number | string | Json[] | { [k: string]: Json }
type Objeto = Record<string, unknown>

interface Opcao {
  id: string
  nome: string
}
interface Campo {
  id: string
  nome: string
  ordem: number
  config: { tipo: string; opcoes?: Opcao[]; casas?: number; unidade?: string }
}
interface Grupo {
  id: string
  nome: string
  tipo: string
}
interface Entrada {
  id: string
  dia: string
  realizado: Record<string, unknown>
  criado_em: string
}

/** Os campos do grupo Gastos que o servidor sabe usar. */
export interface EstruturaGastos {
  espacoId: string
  grupo: Grupo
  valor: Campo
  categoria: Campo | null
  descricao: Campo | null
}

export interface Gasto {
  id: string
  dia: string
  valor: number
  categoria: string | null
  descricao: string | null
}

class ErroDaFerramenta extends Error {}

// ——— Ambiente ———

function env(nome: string): string | undefined {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } }
  const v = g.process?.env?.[nome]
  return v && v.trim() ? v.trim() : undefined
}

function supabaseUrl(): string {
  return (env('SUPABASE_URL') ?? env('VITE_SUPABASE_URL') ?? URL_PADRAO).replace(/\/$/, '')
}

function supabaseChave(): string {
  return (
    env('SUPABASE_PUBLISHABLE_KEY') ??
    env('VITE_SUPABASE_PUBLISHABLE_KEY') ??
    env('SUPABASE_ANON_KEY') ??
    CHAVE_PADRAO
  )
}

// ——— Texto e datas ———

export function normalizar(t: string): string {
  return t
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

/** Hoje no fuso do app, como AAAA-MM-DD. */
export function hoje(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(agora)
}

const RE_DIA = /^(\d{4})-(\d{2})-(\d{2})$/
const RE_MES = /^(\d{4})-(\d{2})$/

export function diaValido(d: string): boolean {
  const m = RE_DIA.exec(d)
  if (!m) return false
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])]
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= ultimoDiaDoMes(ano, mes)
}

function ultimoDiaDoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}

/** Primeiro e último dia de um mês AAAA-MM. */
export function limitesDoMes(mes: string): { de: string; ate: string } {
  const m = RE_MES.exec(mes)
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) {
    throw new ErroDaFerramenta(`Mês inválido: "${mes}". Use AAAA-MM, por exemplo 2026-12.`)
  }
  const ultimo = String(ultimoDiaDoMes(Number(m[1]), Number(m[2]))).padStart(2, '0')
  return { de: `${mes}-01`, ate: `${mes}-${ultimo}` }
}

function exigirDia(d: unknown, nome: string): string {
  if (typeof d !== 'string' || !diaValido(d)) {
    throw new ErroDaFerramenta(`"${nome}" precisa ser uma data AAAA-MM-DD válida.`)
  }
  return d
}

export function reais(v: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
}

function arredondar(v: number, casas: number): number {
  const f = 10 ** casas
  return Math.round(v * f) / f
}

// ——— Estrutura do grupo Gastos ———

/**
 * Acha, entre os grupos e campos do espaço, o grupo de gastos e os campos de
 * valor, categoria e descrição. O nome do grupo vem de VIRA_TEMPO_GRUPO_GASTOS
 * (padrão "Gastos"); sem ele, vale o grupo que tem um número em R$.
 */
export function acharEstrutura(
  espacoId: string,
  grupos: Grupo[],
  campos: (Campo & { grupo_id: string })[],
  nomeDoGrupo: string,
): EstruturaGastos {
  const camposDe = (g: Grupo) =>
    campos.filter((c) => c.grupo_id === g.id).sort((a, b) => a.ordem - b.ordem)
  const temReais = (g: Grupo) =>
    camposDe(g).some((c) => c.config.tipo === 'numero' && c.config.unidade === 'R$')

  const alvo = normalizar(nomeDoGrupo)
  const grupo = grupos.find((g) => normalizar(g.nome) === alvo) ?? grupos.find(temReais) ?? null
  if (!grupo) {
    const nomes = grupos.map((g) => g.nome).join(', ') || 'nenhum'
    throw new ErroDaFerramenta(
      `Não achei o grupo "${nomeDoGrupo}" no Vira-Tempo. Crie-o no app (receita Gastos) ` +
        `e tente de novo. Grupos que existem: ${nomes}.`,
    )
  }

  const meus = camposDe(grupo)
  const numeros = meus.filter((c) => c.config.tipo === 'numero')
  const valor =
    numeros.find((c) => c.config.unidade === 'R$') ??
    numeros.find((c) => normalizar(c.nome) === 'valor') ??
    numeros[0]
  if (!valor) {
    throw new ErroDaFerramenta(`O grupo "${grupo.nome}" não tem um campo de número para o valor.`)
  }
  const categoria = meus.find((c) => c.config.tipo === 'selecao') ?? null
  const descricao = meus.find((c) => c.config.tipo === 'texto') ?? null
  return { espacoId, grupo, valor, categoria, descricao }
}

function nomeDaOpcao(campo: Campo | null, id: unknown): string | null {
  if (!campo || typeof id !== 'string') return null
  return campo.config.opcoes?.find((o) => o.id === id)?.nome ?? null
}

export function paraGasto(e: Entrada, est: EstruturaGastos): Gasto | null {
  const bruto = e.realizado?.[est.valor.id]
  const valor = typeof bruto === 'number' ? bruto : Number(bruto)
  if (bruto === null || bruto === undefined || !Number.isFinite(valor)) return null
  const desc = est.descricao ? e.realizado?.[est.descricao.id] : null
  return {
    id: e.id,
    dia: e.dia,
    valor,
    categoria: nomeDaOpcao(est.categoria, est.categoria ? e.realizado?.[est.categoria.id] : null),
    descricao: typeof desc === 'string' && desc ? desc : null,
  }
}

export function resumir(gastos: Gasto[], mes: string, diaAtual: string) {
  const { de, ate } = limitesDoMes(mes)
  const total = arredondar(
    gastos.reduce((s, g) => s + g.valor, 0),
    2,
  )
  const porCategoria = new Map<string, { total: number; quantidade: number }>()
  const porDia = new Map<string, number>()
  for (const g of gastos) {
    const k = g.categoria ?? 'Sem categoria'
    const atual = porCategoria.get(k) ?? { total: 0, quantidade: 0 }
    porCategoria.set(k, { total: atual.total + g.valor, quantidade: atual.quantidade + 1 })
    porDia.set(g.dia, (porDia.get(g.dia) ?? 0) + g.valor)
  }
  // dias do mês já passados (o mês corrente conta até hoje)
  const fim = diaAtual < de ? null : diaAtual > ate ? ate : diaAtual
  const diasContados = fim ? Number(fim.slice(8, 10)) : 0
  const maiorDia = [...porDia.entries()].sort((a, b) => b[1] - a[1])[0]
  return {
    mes,
    de,
    ate,
    total,
    totalFormatado: reais(total),
    quantidade: gastos.length,
    mediaPorDia: diasContados ? arredondar(total / diasContados, 2) : null,
    diasContados,
    maiorDia: maiorDia ? { dia: maiorDia[0], total: arredondar(maiorDia[1], 2) } : null,
    porCategoria: [...porCategoria.entries()]
      .map(([categoria, v]) => ({
        categoria,
        total: arredondar(v.total, 2),
        quantidade: v.quantidade,
        percentual: total ? arredondar((v.total / total) * 100, 1) : 0,
      }))
      .sort((a, b) => b.total - a.total),
  }
}

// ——— Supabase: sessão do usuário e PostgREST ———

let sessao: { token: string; expiraEm: number } | null = null

async function token(): Promise<string> {
  if (sessao && sessao.expiraEm - 60_000 > Date.now()) return sessao.token
  const email = env('VIRA_TEMPO_EMAIL')
  const senha = env('VIRA_TEMPO_SENHA')
  if (!email || !senha) {
    throw new ErroDaFerramenta(
      'O servidor ainda não foi configurado: faltam VIRA_TEMPO_EMAIL e VIRA_TEMPO_SENHA na Vercel.',
    )
  }
  const r = await fetch(`${supabaseUrl()}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: supabaseChave(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: senha }),
  })
  if (!r.ok) {
    sessao = null
    throw new ErroDaFerramenta(`Não consegui entrar no Vira-Tempo (status ${r.status}).`)
  }
  const corpo = (await r.json()) as { access_token: string; expires_in?: number }
  sessao = { token: corpo.access_token, expiraEm: Date.now() + (corpo.expires_in ?? 3600) * 1000 }
  return sessao.token
}

async function rest<T>(
  caminho: string,
  init: { method?: string; body?: Json; prefer?: string } = {},
): Promise<T> {
  const metodo = init.method ?? 'GET'
  const headers: Record<string, string> = {
    apikey: supabaseChave(),
    Authorization: `Bearer ${await token()}`,
    'Accept-Profile': 'vira_tempo',
    'Content-Profile': 'vira_tempo',
  }
  if (init.body !== undefined) headers['Content-Type'] = 'application/json'
  if (init.prefer) headers.Prefer = init.prefer
  const r = await fetch(`${supabaseUrl()}/rest/v1/${caminho}`, {
    method: metodo,
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
  if (r.status === 401) sessao = null
  if (!r.ok) {
    const detalhe = await r.text().catch(() => '')
    throw new ErroDaFerramenta(
      `O Supabase recusou a operação (status ${r.status}). ${detalhe.slice(0, 300)}`,
    )
  }
  if (r.status === 204) return undefined as T
  return (await r.json()) as T
}

async function espacoId(): Promise<string> {
  const fixo = env('VIRA_TEMPO_ESPACO_ID')
  if (fixo) return fixo
  const e = await rest<{ id: string }>('rpc/meu_espaco', { method: 'POST', body: {} })
  return e.id
}

async function carregarEstrutura(): Promise<EstruturaGastos> {
  const espaco = await espacoId()
  const q = `espaco_id=eq.${espaco}&excluida=is.false`
  const [grupos, campos] = await Promise.all([
    rest<Grupo[]>(`grupos?${q}&select=id,nome,tipo&order=ordem.asc`),
    rest<(Campo & { grupo_id: string })[]>(
      `campos?${q}&select=id,grupo_id,nome,ordem,config&order=ordem.asc`,
    ),
  ])
  return acharEstrutura(espaco, grupos, campos, env('VIRA_TEMPO_GRUPO_GASTOS') ?? 'Gastos')
}

async function buscarGastos(est: EstruturaGastos, de: string, ate: string): Promise<Gasto[]> {
  const linhas = await rest<Entrada[]>(
    `entradas?espaco_id=eq.${est.espacoId}&grupo_id=eq.${est.grupo.id}` +
      `&excluida=is.false&estado=eq.realizada&dia=gte.${de}&dia=lte.${ate}` +
      `&select=id,dia,realizado,criado_em&order=dia.asc,criado_em.asc`,
  )
  return linhas.map((e) => paraGasto(e, est)).filter((g): g is Gasto => g !== null)
}

// ——— Ferramentas ———

interface Ferramenta {
  name: string
  title: string
  description: string
  inputSchema: Objeto
  annotations?: Objeto
  executar: (args: Objeto) => Promise<Objeto>
}

export const FERRAMENTAS_GASTOS: Ferramenta[] = [
  {
    name: 'ver_categorias',
    title: 'Ver categorias de gastos',
    description:
      'Mostra o grupo de gastos do Vira-Tempo e as categorias que existem nele. Use antes de registrar, para escolher uma categoria que exista.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true },
    async executar() {
      const est = await carregarEstrutura()
      return {
        grupo: est.grupo.nome,
        categorias: est.categoria?.config.opcoes?.map((o) => o.nome) ?? [],
        aceitaDescricao: Boolean(est.descricao),
        moeda: est.valor.config.unidade ?? null,
      }
    },
  },
  {
    name: 'registrar_gasto',
    title: 'Registrar gasto',
    description:
      'Registra um gasto já feito no Vira-Tempo (grupo Gastos). O dia padrão é hoje no fuso de São Paulo.',
    inputSchema: {
      type: 'object',
      properties: {
        valor: { type: 'number', exclusiveMinimum: 0, description: 'Valor em reais, ex.: 32.5' },
        dia: { type: 'string', description: 'Dia do gasto, AAAA-MM-DD. Padrão: hoje.' },
        categoria: {
          type: 'string',
          description: 'Nome de uma categoria que exista (veja ver_categorias).',
        },
        descricao: {
          type: 'string',
          description: 'Com quê. Só é guardada se o grupo tiver um campo de texto.',
        },
      },
      required: ['valor'],
      additionalProperties: false,
    },
    async executar(args) {
      const valorBruto = Number(args.valor)
      if (!Number.isFinite(valorBruto) || valorBruto <= 0) {
        throw new ErroDaFerramenta('"valor" precisa ser um número maior que zero.')
      }
      const dia = args.dia === undefined ? hoje() : exigirDia(args.dia, 'dia')
      const est = await carregarEstrutura()
      const valor = arredondar(valorBruto, est.valor.config.casas ?? 2)

      const realizado: Record<string, Json> = { [est.valor.id]: valor }
      let categoria: string | null = null
      if (typeof args.categoria === 'string' && args.categoria.trim()) {
        const opcoes = est.categoria?.config.opcoes ?? []
        const achada = opcoes.find((o) => normalizar(o.nome) === normalizar(String(args.categoria)))
        if (!est.categoria || !achada) {
          throw new ErroDaFerramenta(
            `Não existe a categoria "${args.categoria}". Categorias: ${
              opcoes.map((o) => o.nome).join(', ') || 'nenhuma'
            }.`,
          )
        }
        realizado[est.categoria.id] = achada.id
        categoria = achada.nome
      }
      const avisos: string[] = []
      if (typeof args.descricao === 'string' && args.descricao.trim()) {
        if (est.descricao) realizado[est.descricao.id] = args.descricao.trim().slice(0, 500)
        else avisos.push('O grupo não tem campo de texto, então a descrição não foi guardada.')
      }

      const [criada] = await rest<Entrada[]>('entradas', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          id: crypto.randomUUID(),
          espaco_id: est.espacoId,
          grupo_id: est.grupo.id,
          dia,
          estado: 'realizada',
          planejado: {},
          realizado,
        },
      })
      return {
        registrado: true,
        id: criada?.id ?? null,
        dia,
        valor,
        valorFormatado: reais(valor),
        categoria,
        ...(avisos.length ? { avisos } : {}),
      }
    },
  },
  {
    name: 'listar_gastos',
    title: 'Listar gastos',
    description:
      'Lista os gastos registrados num intervalo de dias (padrão: o mês atual), do mais antigo ao mais novo, com o total.',
    inputSchema: {
      type: 'object',
      properties: {
        de: {
          type: 'string',
          description: 'Primeiro dia, AAAA-MM-DD. Padrão: dia 1 do mês de "ate".',
        },
        ate: { type: 'string', description: 'Último dia, AAAA-MM-DD. Padrão: hoje.' },
        categoria: { type: 'string', description: 'Só gastos desta categoria.' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    async executar(args) {
      const agora = hoje()
      const ate = args.ate === undefined ? agora : exigirDia(args.ate, 'ate')
      const de = args.de === undefined ? `${ate.slice(0, 7)}-01` : exigirDia(args.de, 'de')
      if (de > ate) throw new ErroDaFerramenta('"de" precisa vir antes de "ate".')
      const est = await carregarEstrutura()
      let gastos = await buscarGastos(est, de, ate)
      if (typeof args.categoria === 'string' && args.categoria.trim()) {
        const alvo = normalizar(args.categoria)
        gastos = gastos.filter((g) => normalizar(g.categoria ?? 'Sem categoria') === alvo)
      }
      const total = arredondar(
        gastos.reduce((s, g) => s + g.valor, 0),
        2,
      )
      return {
        de,
        ate,
        quantidade: gastos.length,
        total,
        totalFormatado: reais(total),
        gastos: gastos as unknown as Json,
      }
    },
  },
  {
    name: 'resumo_do_mes',
    title: 'Resumo do mês',
    description:
      'Resumo dos gastos de um mês: total, quantidade, média por dia, dia de maior gasto e total por categoria.',
    inputSchema: {
      type: 'object',
      properties: { mes: { type: 'string', description: 'Mês, AAAA-MM. Padrão: o mês atual.' } },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    async executar(args) {
      const agora = hoje()
      const mes = typeof args.mes === 'string' && args.mes ? args.mes : agora.slice(0, 7)
      const { de, ate } = limitesDoMes(mes)
      const est = await carregarEstrutura()
      return resumir(await buscarGastos(est, de, ate), mes, agora)
    },
  },
]

// ——— App todo: planilhas, tarefas, agenda e metas ———

interface GrupoCompleto extends Grupo {
  campos: Campo[]
}
interface Biblioteca {
  espacoId: string
  grupos: GrupoCompleto[]
}
interface Linha {
  id: string
  [k: string]: unknown
}

const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const RE_HORA = /^([01]?\d|2[0-3]):([0-5]\d)$/

function exigirId(v: unknown, nome = 'id'): string {
  if (typeof v !== 'string' || !RE_UUID.test(v)) {
    throw new ErroDaFerramenta(`"${nome}" precisa ser um id (uuid) que veio de uma listagem.`)
  }
  return v
}

function exigirConfirmacao(args: Objeto) {
  if (args.confirmar !== true) {
    throw new ErroDaFerramenta('Para excluir, mande "confirmar": true.')
  }
}

export function horaParaMinutos(v: unknown, nome: string): number {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1439) return v
  const m = typeof v === 'string' ? RE_HORA.exec(v.trim()) : null
  if (!m) throw new ErroDaFerramenta(`"${nome}" precisa ser um horário HH:MM, ex.: 14:30.`)
  return Number(m[1]) * 60 + Number(m[2])
}

export function minutosParaHora(v: unknown): string | null {
  if (typeof v !== 'number') return null
  const h = Math.floor(v / 60)
  return `${String(h).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`
}

/** "1h30", "90min", "2h", "1:30" ou um número de minutos. */
export function duracaoParaMinutos(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return Math.round(v)
  if (typeof v !== 'string') return null
  const t = normalizar(v).replace(/\s+/g, '')
  let m = /^(\d+):([0-5]\d)$/.exec(t)
  if (m) return Number(m[1]) * 60 + Number(m[2])
  m = /^(?:(\d+(?:[.,]\d+)?)h)?(?:(\d+)(?:min|m)?)?$/.exec(t)
  if (m && (m[1] || m[2])) {
    return Math.round(Number((m[1] ?? '0').replace(',', '.')) * 60 + Number(m[2] ?? 0))
  }
  return null
}

function minutosParaDuracao(v: number): string {
  const h = Math.floor(v / 60)
  const m = v % 60
  return h ? (m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`) : `${m}min`
}

function acharOpcao(c: Campo, nome: unknown): Opcao {
  const opcoes = c.config.opcoes ?? []
  const achada =
    typeof nome === 'string' ? opcoes.find((o) => normalizar(o.nome) === normalizar(nome)) : null
  if (!achada) {
    throw new ErroDaFerramenta(
      `"${String(nome)}" não é uma opção de "${c.nome}". Opções: ${
        opcoes.map((o) => o.nome).join(', ') || 'nenhuma'
      }.`,
    )
  }
  return achada
}

/** Converte o valor como a pessoa fala para o formato guardado no campo. */
export function paraValorDoCampo(c: Campo, v: unknown): Json {
  if (v === null) return null
  const cfg = c.config as Campo['config'] & { minimo?: number; maximo?: number; escala?: number }
  const falhou = (como: string) => new ErroDaFerramenta(`Valor inválido para "${c.nome}": ${como}.`)
  switch (cfg.tipo) {
    case 'simnao': {
      if (typeof v === 'boolean') return v
      const t = normalizar(String(v))
      if (['sim', 's', 'true', 'feito'].includes(t)) return true
      if (['nao', 'n', 'false'].includes(t)) return false
      throw falhou('use true ou false')
    }
    case 'numero': {
      const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'))
      if (!Number.isFinite(n)) throw falhou('precisa ser um número')
      if (cfg.minimo !== undefined && n < cfg.minimo) throw falhou(`o mínimo é ${cfg.minimo}`)
      if (cfg.maximo !== undefined && n > cfg.maximo) throw falhou(`o máximo é ${cfg.maximo}`)
      return arredondar(n, cfg.casas ?? 2)
    }
    case 'duracao': {
      const n = duracaoParaMinutos(v)
      if (n === null) throw falhou('use minutos ou algo como "1h30"')
      return n
    }
    case 'selecao':
      return acharOpcao(c, v).id
    case 'multiselecao': {
      const nomes = Array.isArray(v) ? v : String(v).split(',')
      return nomes.map((n) => acharOpcao(c, String(n).trim()).id)
    }
    case 'texto':
      return String(v).slice(0, 2000)
    case 'avaliacao': {
      const n = Number(v)
      const escala = cfg.escala ?? 5
      if (!Number.isInteger(n) || n < 1 || n > escala) throw falhou(`de 1 a ${escala}`)
      return n
    }
    case 'horario':
      return horaParaMinutos(v, c.nome)
    default:
      throw falhou(`tipo ${cfg.tipo} não suportado`)
  }
}

/** O valor guardado, do jeito que se lê na tela. */
export function exibirValorDoCampo(c: Campo, v: unknown): unknown {
  if (v === null || v === undefined) return null
  switch (c.config.tipo) {
    case 'selecao':
      return c.config.opcoes?.find((o) => o.id === v)?.nome ?? v
    case 'multiselecao':
      return Array.isArray(v)
        ? v.map((id) => c.config.opcoes?.find((o) => o.id === id)?.nome ?? id)
        : v
    case 'duracao':
      return typeof v === 'number' ? minutosParaDuracao(v) : v
    case 'horario':
      return minutosParaHora(v) ?? v
    default:
      return v
  }
}

export function converterValores(g: GrupoCompleto, valores: unknown): Record<string, Json> {
  if (valores === undefined) return {}
  if (!valores || typeof valores !== 'object' || Array.isArray(valores)) {
    throw new ErroDaFerramenta('"valores" precisa ser um objeto { "nome do campo": valor }.')
  }
  const saida: Record<string, Json> = {}
  for (const [nome, v] of Object.entries(valores as Objeto)) {
    const c = g.campos.find((x) => normalizar(x.nome) === normalizar(nome))
    if (!c) {
      throw new ErroDaFerramenta(
        `O grupo "${g.nome}" não tem o campo "${nome}". Campos: ${g.campos.map((x) => x.nome).join(', ')}.`,
      )
    }
    saida[c.id] = paraValorDoCampo(c, v)
  }
  return saida
}

function exibirValores(g: GrupoCompleto | undefined, valores: unknown): Record<string, unknown> {
  const saida: Record<string, unknown> = {}
  if (!valores || typeof valores !== 'object') return saida
  for (const [id, v] of Object.entries(valores as Objeto)) {
    const c = g?.campos.find((x) => x.id === id)
    saida[c?.nome ?? id] = c ? exibirValorDoCampo(c, v) : v
  }
  return saida
}

export function somarDias(dia: string, n: number): string {
  const [a, m, d] = dia.split('-').map(Number)
  const t = new Date(Date.UTC(a!, m! - 1, d! + n))
  return t.toISOString().slice(0, 10)
}

async function carregarBiblioteca(): Promise<Biblioteca> {
  const espaco = await espacoId()
  const q = `espaco_id=eq.${espaco}&excluida=is.false`
  const [grupos, campos] = await Promise.all([
    rest<Grupo[]>(`grupos?${q}&select=id,nome,tipo&order=ordem.asc`),
    rest<(Campo & { grupo_id: string })[]>(
      `campos?${q}&select=id,grupo_id,nome,ordem,config,obrigatorio&order=ordem.asc`,
    ),
  ])
  return {
    espacoId: espaco,
    grupos: grupos.map((g) => ({ ...g, campos: campos.filter((c) => c.grupo_id === g.id) })),
  }
}

function acharGrupo(b: Biblioteca, nome: unknown): GrupoCompleto {
  const g =
    typeof nome === 'string' ? b.grupos.find((x) => normalizar(x.nome) === normalizar(nome)) : null
  if (!g) {
    throw new ErroDaFerramenta(
      `Não achei o grupo "${String(nome)}". Grupos: ${b.grupos.map((x) => x.nome).join(', ') || 'nenhum'}.`,
    )
  }
  return g
}

/** Mudança parcial pela função de sincronizar do app (0010): mescla campo a campo. */
async function sincronizar(tabela: string, id: string, valores: Record<string, Json>) {
  await rest('rpc/sincronizar', {
    method: 'POST',
    body: { p_tabela: tabela, p_id: id, p_valores: valores },
  })
}

async function umaLinha(tabela: string, id: string, select: string, espaco: string) {
  const [l] = await rest<Linha[]>(`${tabela}?id=eq.${id}&espaco_id=eq.${espaco}&select=${select}`)
  if (!l) throw new ErroDaFerramenta(`Não achei esse item em ${tabela}.`)
  return l
}

function entradaParaSaida(e: Linha, b: Biblioteca) {
  const g = b.grupos.find((x) => x.id === e.grupo_id)
  return {
    id: e.id,
    dia: e.dia,
    grupo: g?.nome ?? null,
    estado: e.estado,
    inicio: minutosParaHora(e.inicio),
    fim: minutosParaHora(e.fim),
    planejado: exibirValores(g, e.planejado),
    realizado: exibirValores(g, e.realizado),
  }
}

const ESTADOS = ['planejada', 'realizada', 'naofeita']
const CONFIRMAR = {
  type: 'boolean',
  const: true,
  description: 'Precisa ser true. Só exclua quando a pessoa pediu.',
}
const DIA = (d: string) => ({ type: 'string', description: `${d}, AAAA-MM-DD.` })
const HORA = (d: string) => ({ type: 'string', description: `${d}, HH:MM.` })
const ID = { type: 'string', description: 'Id que veio de uma listagem.' }
const VALORES = {
  type: 'object',
  description:
    'Valores por nome de campo, como na tela: { "Matéria": "Cálculo", "Tempo": "1h30", "Feito": true }. Seleção pelo nome da opção; duração em minutos ou "1h30"; horário HH:MM.',
  additionalProperties: true,
}
const fechado = (properties: Objeto, required: string[] = []) => ({
  type: 'object',
  properties,
  ...(required.length ? { required } : {}),
  additionalProperties: false,
})

export const FERRAMENTAS_GERAIS: Ferramenta[] = [
  {
    name: 'ver_estrutura',
    title: 'Ver grupos, campos e períodos',
    description:
      'Mostra o que o Vira-Tempo acompanha: grupos (ficha = uma linha por dia; repetivel = várias), seus campos com tipo e opções, e os períodos. Use antes de registrar ou editar entradas.',
    inputSchema: fechado({}),
    annotations: { readOnlyHint: true },
    async executar() {
      const b = await carregarBiblioteca()
      const periodos = await rest<Linha[]>(
        `periodos?espaco_id=eq.${b.espacoId}&excluida=is.false&select=nome,padrao,inicio,fim`,
      )
      return {
        grupos: b.grupos.map((g) => ({
          nome: g.nome,
          tipo: g.tipo,
          campos: g.campos.map((c) => {
            const cfg = c.config as Campo['config'] & { escala?: number }
            return {
              nome: c.nome,
              tipo: cfg.tipo,
              ...(cfg.opcoes ? { opcoes: cfg.opcoes.map((o) => o.nome) } : {}),
              ...(cfg.unidade ? { unidade: cfg.unidade } : {}),
              ...(cfg.escala ? { escala: cfg.escala } : {}),
            }
          }),
        })),
        periodos: periodos as unknown as Json,
      }
    },
  },
  {
    name: 'listar_entradas',
    title: 'Listar entradas da planilha',
    description:
      'Lista as entradas (linhas da planilha de cada dia) num intervalo, com valores planejados e realizados por nome de campo. Padrão: hoje.',
    inputSchema: fechado({
      de: DIA('Primeiro dia. Padrão: hoje'),
      ate: DIA('Último dia. Padrão: igual a "de"'),
      grupo: { type: 'string', description: 'Só deste grupo.' },
      estado: { type: 'string', enum: ESTADOS },
    }),
    annotations: { readOnlyHint: true },
    async executar(args) {
      const de = args.de === undefined ? hoje() : exigirDia(args.de, 'de')
      const ate = args.ate === undefined ? de : exigirDia(args.ate, 'ate')
      if (de > ate) throw new ErroDaFerramenta('"de" precisa vir antes de "ate".')
      if (args.estado !== undefined && !ESTADOS.includes(String(args.estado))) {
        throw new ErroDaFerramenta(`"estado" precisa ser ${ESTADOS.join(', ')}.`)
      }
      const b = await carregarBiblioteca()
      const g = args.grupo === undefined ? null : acharGrupo(b, args.grupo)
      const linhas = await rest<Linha[]>(
        `entradas?espaco_id=eq.${b.espacoId}&excluida=is.false&dia=gte.${de}&dia=lte.${ate}` +
          (g ? `&grupo_id=eq.${g.id}` : '') +
          (args.estado ? `&estado=eq.${args.estado}` : '') +
          `&select=id,dia,grupo_id,estado,inicio,fim,planejado,realizado` +
          `&order=dia.asc,inicio.asc.nullslast,criado_em.asc&limit=500`,
      )
      return {
        de,
        ate,
        quantidade: linhas.length,
        entradas: linhas.map((e) => entradaParaSaida(e, b)) as unknown as Json,
      }
    },
  },
  {
    name: 'registrar_entrada',
    title: 'Registrar entrada na planilha',
    description:
      'Registra uma entrada num grupo (ex.: estudo, treino, sono). "realizada" guarda os valores como feito; "planejada" como plano. Num grupo do tipo ficha, junta na linha do dia se já existir.',
    inputSchema: fechado(
      {
        grupo: { type: 'string', description: 'Nome do grupo (veja ver_estrutura).' },
        dia: DIA('Dia. Padrão: hoje'),
        estado: {
          type: 'string',
          enum: ['realizada', 'planejada'],
          description: 'Padrão: realizada.',
        },
        valores: VALORES,
        inicio: HORA('Começo do bloco na agenda, opcional'),
        fim: HORA('Fim do bloco na agenda, opcional'),
      },
      ['grupo', 'valores'],
    ),
    async executar(args) {
      const dia = args.dia === undefined ? hoje() : exigirDia(args.dia, 'dia')
      const estado = args.estado === undefined ? 'realizada' : String(args.estado)
      if (!['realizada', 'planejada'].includes(estado)) {
        throw new ErroDaFerramenta('"estado" precisa ser realizada ou planejada.')
      }
      const b = await carregarBiblioteca()
      const g = acharGrupo(b, args.grupo)
      const valores = converterValores(g, args.valores)
      const lado = estado === 'realizada' ? 'realizado' : 'planejado'
      const inicio = args.inicio === undefined ? null : horaParaMinutos(args.inicio, 'inicio')
      const fim = args.fim === undefined ? null : horaParaMinutos(args.fim, 'fim')
      if (inicio !== null && fim !== null && fim < inicio) {
        throw new ErroDaFerramenta('"fim" precisa ser depois de "inicio".')
      }

      if (g.tipo === 'ficha') {
        const [existente] = await rest<Linha[]>(
          `entradas?espaco_id=eq.${b.espacoId}&grupo_id=eq.${g.id}&dia=eq.${dia}&excluida=is.false&select=id&limit=1`,
        )
        if (existente) {
          await sincronizar('entradas', existente.id, {
            [lado]: valores,
            ...(estado === 'realizada' ? { estado } : {}),
            ...(inicio !== null ? { inicio } : {}),
            ...(fim !== null ? { fim } : {}),
          })
          const l = await umaLinha('entradas', existente.id, '*', b.espacoId)
          return { juntouNaLinhaDoDia: true, entrada: entradaParaSaida(l, b) as unknown as Json }
        }
      }
      const [criada] = await rest<Linha[]>('entradas', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          id: crypto.randomUUID(),
          espaco_id: b.espacoId,
          grupo_id: g.id,
          dia,
          estado,
          planejado: lado === 'planejado' ? valores : {},
          realizado: lado === 'realizado' ? valores : {},
          inicio,
          fim,
        },
      })
      return { entrada: entradaParaSaida(criada!, b) as unknown as Json }
    },
  },
  {
    name: 'atualizar_entrada',
    title: 'Editar entrada',
    description:
      'Muda uma entrada: valores (só os campos mandados mudam; null apaga um campo), estado, dia ou horário.',
    inputSchema: fechado(
      {
        id: ID,
        realizado: VALORES,
        planejado: VALORES,
        estado: { type: 'string', enum: ESTADOS },
        dia: DIA('Novo dia'),
        inicio: HORA('Novo começo'),
        fim: HORA('Novo fim'),
      },
      ['id'],
    ),
    async executar(args) {
      const id = exigirId(args.id)
      const b = await carregarBiblioteca()
      const atual = await umaLinha('entradas', id, 'id,grupo_id', b.espacoId)
      const g = b.grupos.find((x) => x.id === atual.grupo_id)
      if (!g) throw new ErroDaFerramenta('O grupo dessa entrada foi excluído.')
      const mudanca: Record<string, Json> = {}
      if (args.realizado !== undefined) mudanca.realizado = converterValores(g, args.realizado)
      if (args.planejado !== undefined) mudanca.planejado = converterValores(g, args.planejado)
      if (args.estado !== undefined) {
        if (!ESTADOS.includes(String(args.estado))) {
          throw new ErroDaFerramenta(`"estado" precisa ser ${ESTADOS.join(', ')}.`)
        }
        mudanca.estado = String(args.estado)
      }
      if (args.dia !== undefined) mudanca.dia = exigirDia(args.dia, 'dia')
      if (args.inicio !== undefined) mudanca.inicio = horaParaMinutos(args.inicio, 'inicio')
      if (args.fim !== undefined) mudanca.fim = horaParaMinutos(args.fim, 'fim')
      if (!Object.keys(mudanca).length) throw new ErroDaFerramenta('Nada para mudar.')
      await sincronizar('entradas', id, mudanca)
      return {
        entrada: entradaParaSaida(
          await umaLinha('entradas', id, '*', b.espacoId),
          b,
        ) as unknown as Json,
      }
    },
  },
  {
    name: 'excluir_entrada',
    title: 'Excluir entrada',
    description:
      'Exclui uma entrada (ou um gasto). Fica marcada como excluída no banco, como o Desfazer do app. Só use quando a pessoa pedir.',
    inputSchema: fechado({ id: ID, confirmar: CONFIRMAR }, ['id', 'confirmar']),
    annotations: { destructiveHint: true },
    async executar(args) {
      exigirConfirmacao(args)
      const id = exigirId(args.id)
      const espaco = await espacoId()
      await umaLinha('entradas', id, 'id', espaco)
      await sincronizar('entradas', id, { excluida: true })
      return { excluida: true, id }
    },
  },
  {
    name: 'listar_tarefas',
    title: 'Listar tarefas',
    description: 'Lista as tarefas (com prazo e subitens). Padrão: só as que faltam fazer.',
    inputSchema: fechado({
      incluirFeitas: { type: 'boolean', description: 'Também as já feitas. Padrão: false.' },
    }),
    annotations: { readOnlyHint: true },
    async executar(args) {
      const espaco = await espacoId()
      const tarefas = await rest<Linha[]>(
        `tarefas?espaco_id=eq.${espaco}&excluida=is.false` +
          (args.incluirFeitas === true ? '' : '&feita_em=is.null') +
          `&select=id,titulo,prazo,feita_em,subitens&order=prazo.asc.nullslast,criado_em.asc&limit=500`,
      )
      return { quantidade: tarefas.length, tarefas: tarefas as unknown as Json }
    },
  },
  {
    name: 'criar_tarefa',
    title: 'Criar tarefa',
    description: 'Cria uma tarefa. Sem feito, ela passa para o dia seguinte até ser feita.',
    inputSchema: fechado(
      {
        titulo: { type: 'string', description: 'O que fazer.' },
        prazo: DIA('Prazo, opcional'),
        subitens: { type: 'array', items: { type: 'string' }, description: 'Passos, opcional.' },
      },
      ['titulo'],
    ),
    async executar(args) {
      const titulo = typeof args.titulo === 'string' ? args.titulo.trim() : ''
      if (!titulo || titulo.length > 200) throw new ErroDaFerramenta('"titulo" de 1 a 200 letras.')
      const prazo = args.prazo === undefined ? null : exigirDia(args.prazo, 'prazo')
      const subitens = Array.isArray(args.subitens)
        ? args.subitens.map((s) => ({
            id: crypto.randomUUID(),
            titulo: String(s).slice(0, 200),
            feito: false,
          }))
        : []
      const [criada] = await rest<Linha[]>('tarefas', {
        method: 'POST',
        prefer: 'return=representation',
        body: { id: crypto.randomUUID(), espaco_id: await espacoId(), titulo, prazo, subitens },
      })
      return { tarefa: { id: criada?.id ?? null, titulo, prazo, subitens } as unknown as Json }
    },
  },
  {
    name: 'concluir_tarefa',
    title: 'Marcar tarefa como feita',
    description:
      'Marca uma tarefa como feita (hoje, ou no dia dado). Com desfazer: true, volta a faltar.',
    inputSchema: fechado(
      { id: ID, dia: DIA('Dia em que foi feita. Padrão: hoje'), desfazer: { type: 'boolean' } },
      ['id'],
    ),
    async executar(args) {
      const id = exigirId(args.id)
      const espaco = await espacoId()
      await umaLinha('tarefas', id, 'id', espaco)
      const feita =
        args.desfazer === true ? null : args.dia === undefined ? hoje() : exigirDia(args.dia, 'dia')
      await sincronizar('tarefas', id, { feita_em: feita })
      return { id, feita_em: feita }
    },
  },
  {
    name: 'excluir_tarefa',
    title: 'Excluir tarefa',
    description:
      'Exclui uma tarefa (fica marcada como excluída, como o Desfazer do app). Só quando a pessoa pedir.',
    inputSchema: fechado({ id: ID, confirmar: CONFIRMAR }, ['id', 'confirmar']),
    annotations: { destructiveHint: true },
    async executar(args) {
      exigirConfirmacao(args)
      const id = exigirId(args.id)
      const espaco = await espacoId()
      await umaLinha('tarefas', id, 'id', espaco)
      await sincronizar('tarefas', id, { excluida: true })
      return { excluida: true, id }
    },
  },
  {
    name: 'listar_eventos',
    title: 'Listar compromissos',
    description: 'Lista os compromissos com horário da agenda. Padrão: de hoje até daqui a 7 dias.',
    inputSchema: fechado({
      de: DIA('Primeiro dia. Padrão: hoje'),
      ate: DIA('Último dia. Padrão: de + 7'),
    }),
    annotations: { readOnlyHint: true },
    async executar(args) {
      const de = args.de === undefined ? hoje() : exigirDia(args.de, 'de')
      const ate = args.ate === undefined ? somarDias(de, 7) : exigirDia(args.ate, 'ate')
      if (de > ate) throw new ErroDaFerramenta('"de" precisa vir antes de "ate".')
      const espaco = await espacoId()
      const eventos = await rest<Linha[]>(
        `eventos?espaco_id=eq.${espaco}&excluida=is.false&dia=gte.${de}&dia=lte.${ate}` +
          `&select=id,titulo,dia,inicio,fim,local&order=dia.asc,inicio.asc&limit=500`,
      )
      return {
        de,
        ate,
        eventos: eventos.map((e) => ({
          ...e,
          inicio: minutosParaHora(e.inicio),
          fim: minutosParaHora(e.fim),
        })) as unknown as Json,
      }
    },
  },
  {
    name: 'criar_evento',
    title: 'Criar compromisso',
    description: 'Cria um compromisso com horário na agenda.',
    inputSchema: fechado(
      {
        titulo: { type: 'string' },
        dia: DIA('Dia'),
        inicio: HORA('Começo'),
        fim: HORA('Fim'),
        local: { type: 'string' },
      },
      ['titulo', 'dia', 'inicio', 'fim'],
    ),
    async executar(args) {
      const titulo = typeof args.titulo === 'string' ? args.titulo.trim() : ''
      if (!titulo || titulo.length > 200) throw new ErroDaFerramenta('"titulo" de 1 a 200 letras.')
      const dia = exigirDia(args.dia, 'dia')
      const inicio = horaParaMinutos(args.inicio, 'inicio')
      const fim = horaParaMinutos(args.fim, 'fim')
      if (fim < inicio) throw new ErroDaFerramenta('"fim" precisa ser depois de "inicio".')
      const local = typeof args.local === 'string' && args.local.trim() ? args.local.trim() : null
      const [criado] = await rest<Linha[]>('eventos', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          id: crypto.randomUUID(),
          espaco_id: await espacoId(),
          titulo,
          dia,
          inicio,
          fim,
          local,
        },
      })
      return {
        evento: {
          id: criado?.id ?? null,
          titulo,
          dia,
          inicio: args.inicio,
          fim: args.fim,
          local,
        } as unknown as Json,
      }
    },
  },
  {
    name: 'excluir_evento',
    title: 'Excluir compromisso',
    description:
      'Exclui um compromisso (fica marcado como excluído, como o Desfazer do app). Só quando a pessoa pedir.',
    inputSchema: fechado({ id: ID, confirmar: CONFIRMAR }, ['id', 'confirmar']),
    annotations: { destructiveHint: true },
    async executar(args) {
      exigirConfirmacao(args)
      const id = exigirId(args.id)
      const espaco = await espacoId()
      await umaLinha('eventos', id, 'id', espaco)
      await sincronizar('eventos', id, { excluida: true })
      return { excluida: true, id }
    },
  },
  {
    name: 'listar_metas',
    title: 'Listar metas',
    description:
      'Lista as metas de cada período: grupo, campo, "pelo menos" ou "no máximo", alvo que vale hoje, frequência e política do saldo. O saldo em si é calculado no app.',
    inputSchema: fechado({}),
    annotations: { readOnlyHint: true },
    async executar() {
      const b = await carregarBiblioteca()
      const [metas, periodos] = await Promise.all([
        rest<Linha[]>(
          `metas?espaco_id=eq.${b.espacoId}&excluida=is.false` +
            `&select=id,nome,periodo_id,grupo_id,campo_id,agregacao,sentido,alvos,frequencia,dias_da_semana,politica&order=ordem.asc`,
        ),
        rest<Linha[]>(`periodos?espaco_id=eq.${b.espacoId}&excluida=is.false&select=id,nome`),
      ])
      const dia = hoje()
      return {
        metas: metas.map((m) => {
          const g = b.grupos.find((x) => x.id === m.grupo_id)
          const c = g?.campos.find((x) => x.id === m.campo_id)
          const alvos = (m.alvos as { aPartirDe: string; valor: number }[]) ?? []
          const vigente = [...alvos].filter((a) => a.aPartirDe <= dia).pop() ?? alvos[0]
          return {
            id: m.id,
            nome: m.nome,
            periodo: periodos.find((p) => p.id === m.periodo_id)?.nome ?? null,
            grupo: g?.nome ?? null,
            campo: c?.nome ?? null,
            agregacao: m.agregacao,
            sentido: m.sentido === 'maximo' ? 'no máximo' : 'pelo menos',
            alvoDeHoje:
              vigente && c?.config.tipo === 'duracao'
                ? minutosParaDuracao(vigente.valor)
                : (vigente?.valor ?? null),
            frequencia: m.frequencia,
            diasDaSemana: m.dias_da_semana,
            politica: m.politica,
          }
        }) as unknown as Json,
      }
    },
  },
]

export const FERRAMENTAS: Ferramenta[] = [...FERRAMENTAS_GASTOS, ...FERRAMENTAS_GERAIS]

// ——— Protocolo (JSON-RPC 2.0) ———

interface Pedido {
  jsonrpc?: string
  id?: string | number | null
  method?: string
  params?: Objeto
}

function erro(id: Pedido['id'], code: number, message: string) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } }
}

export async function atender(p: Pedido): Promise<Objeto | null> {
  const ehNotificacao = p.id === undefined
  if (p.jsonrpc !== '2.0' || typeof p.method !== 'string') {
    return ehNotificacao ? null : erro(p.id, -32600, 'Pedido inválido')
  }
  if (ehNotificacao) return null

  switch (p.method) {
    case 'initialize': {
      const pedida = String(p.params?.protocolVersion ?? '')
      return {
        jsonrpc: '2.0',
        id: p.id,
        result: {
          protocolVersion: VERSOES_DO_PROTOCOLO.includes(pedida) ? pedida : VERSOES_DO_PROTOCOLO[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'vira-tempo', title: 'Vira-Tempo', version: '0.2.0' },
          instructions:
            'Lê e registra no Vira-Tempo do Gabriel: planilhas de cada dia (entradas por grupo), gastos, tarefas, compromissos e metas. Use ver_estrutura para conhecer grupos e campos. Datas AAAA-MM-DD e horários HH:MM no fuso de São Paulo. Exclusões só quando ele pedir.',
        },
      }
    }
    case 'ping':
      return { jsonrpc: '2.0', id: p.id, result: {} }
    case 'tools/list':
      return {
        jsonrpc: '2.0',
        id: p.id,
        result: {
          tools: FERRAMENTAS.map(({ name, title, description, inputSchema, annotations }) => ({
            name,
            title,
            description,
            inputSchema,
            ...(annotations ? { annotations } : {}),
          })),
        },
      }
    case 'tools/call': {
      const nome = String(p.params?.name ?? '')
      const f = FERRAMENTAS.find((x) => x.name === nome)
      if (!f) return erro(p.id, -32602, `Ferramenta desconhecida: ${nome}`)
      const args = (p.params?.arguments ?? {}) as Objeto
      try {
        const resultado = await f.executar(args)
        return {
          jsonrpc: '2.0',
          id: p.id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(resultado, null, 2) }],
            structuredContent: resultado,
            isError: false,
          },
        }
      } catch (e) {
        const msg =
          e instanceof ErroDaFerramenta ? e.message : 'Erro inesperado no servidor do Vira-Tempo.'
        if (!(e instanceof ErroDaFerramenta)) console.error(e)
        return {
          jsonrpc: '2.0',
          id: p.id,
          result: { content: [{ type: 'text', text: msg }], isError: true },
        }
      }
    }
    default:
      return erro(p.id, -32601, `Método não suportado: ${p.method}`)
  }
}

// ——— HTTP ———

function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

export function autorizado(req: Request): boolean {
  const segredo = env('VIRA_TEMPO_MCP_TOKEN')
  if (!segredo || segredo.length < 24) return false
  const cabecalho = req.headers.get('authorization') ?? ''
  const doCabecalho = cabecalho.toLowerCase().startsWith('bearer ') ? cabecalho.slice(7).trim() : ''
  const daUrl = new URL(req.url).searchParams.get('chave') ?? ''
  return iguais(doCabecalho, segredo) || iguais(daUrl, segredo)
}

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    // sem stream de servidor (GET) e sem sessão para encerrar (DELETE)
    return new Response(null, { status: 405, headers: { Allow: 'POST' } })
  }
  if (!autorizado(req)) {
    return new Response(JSON.stringify(erro(null, -32001, 'Não autorizado')), {
      status: 401,
      headers: JSON_HEADERS,
    })
  }
  let corpo: unknown
  try {
    corpo = await req.json()
  } catch {
    return new Response(JSON.stringify(erro(null, -32700, 'JSON inválido')), {
      status: 400,
      headers: JSON_HEADERS,
    })
  }
  const lote = Array.isArray(corpo)
  const pedidos = (lote ? corpo : [corpo]) as Pedido[]
  const respostas = (await Promise.all(pedidos.map(atender))).filter((r): r is Objeto => r !== null)
  if (!respostas.length) return new Response(null, { status: 202 })
  return new Response(JSON.stringify(lote ? respostas : respostas[0]), {
    status: 200,
    headers: JSON_HEADERS,
  })
}
