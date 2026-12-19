// Servidor MCP do Vira-Tempo (decisão 0017): deixa o Claude registrar e ler os
// gastos pelo grupo "Gastos" do espaço pessoal. Função da Vercel (Edge), no
// mesmo deploy do app, em /api/mcp. Fala o transporte Streamable HTTP do MCP
// sem estado: cada POST traz uma mensagem JSON-RPC e volta uma resposta JSON.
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
  const grupo =
    grupos.find((g) => normalizar(g.nome) === alvo) ?? grupos.find(temReais) ?? null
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

export const FERRAMENTAS: Ferramenta[] = [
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
          serverInfo: { name: 'vira-tempo', title: 'Vira-Tempo: gastos', version: '0.1.0' },
          instructions:
            'Registra e consulta os gastos do Gabriel no Vira-Tempo. Valores em reais; datas AAAA-MM-DD no fuso de São Paulo.',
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
  const respostas = (await Promise.all(pedidos.map(atender))).filter(
    (r): r is Objeto => r !== null,
  )
  if (!respostas.length) return new Response(null, { status: 202 })
  return new Response(JSON.stringify(lote ? respostas : respostas[0]), {
    status: 200,
    headers: JSON_HEADERS,
  })
}
