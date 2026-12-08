import { ehDia, type Dia } from '@/shared/lib/datas'
import { lerDuracao } from '@/shared/lib/duracao'
import { lerHorario } from '@/shared/lib/horario'
import { adicionarOpcao } from './edicao'
import type { Campo, ConfigCampo, EstadoEntrada, Id, TipoCampo, Valor, Valores } from './tipos'

// Importar uma planilha que a pessoa já tem (Excel, Google Sheets, CSV): cada
// linha vira uma entrada do grupo. Tudo aqui é puro; quem grava é a aplicação.

/** Para onde vai cada coluna da planilha importada. */
export type Destino =
  | { tipo: 'ignorar' }
  | { tipo: 'data' }
  | { tipo: 'inicio' }
  | { tipo: 'fim' }
  /** "14:00–15:30" numa coluna só */
  | { tipo: 'horario' }
  | { tipo: 'campo'; campoId: Id }
  /** coluna nova no grupo, criada na hora de importar */
  | { tipo: 'novo'; nome: string; tipoCampo: TipoCampo; unidade?: string }

export type ModoImportacao = 'auto' | 'realizada' | 'planejada'

export interface LinhaImportada {
  /** Número da linha na planilha (1 = primeira), para apontar problemas. */
  linha: number
  dia: Dia
  inicio: number | null
  fim: number | null
  estado: EstadoEntrada
  valores: Valores
}

export interface Problema {
  linha: number
  motivo: string
}

// ——— Ler o texto ———

/**
 * Texto colado do Excel/Sheets (separado por tab) ou CSV (vírgula ou ponto e
 * vírgula, com aspas). Linhas vazias saem.
 */
export function lerTabela(texto: string): string[][] {
  const limpo = texto.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const primeira = limpo.split('\n').find((l) => l.trim()) ?? ''
  const sep = primeira.includes('\t')
    ? '\t'
    : (primeira.match(/;/g)?.length ?? 0) > (primeira.match(/,/g)?.length ?? 0)
      ? ';'
      : ','
  const linhas: string[][] = []
  let linha: string[] = []
  let celula = ''
  let aspas = false
  for (let i = 0; i < limpo.length; i++) {
    const ch = limpo[i]!
    if (aspas) {
      if (ch === '"' && limpo[i + 1] === '"') {
        celula += '"'
        i++
      } else if (ch === '"') aspas = false
      else celula += ch
    } else if (ch === '"' && celula === '') aspas = true
    else if (ch === sep) {
      linha.push(celula.trim())
      celula = ''
    } else if (ch === '\n') {
      linha.push(celula.trim())
      linhas.push(linha)
      linha = []
      celula = ''
    } else celula += ch
  }
  linha.push(celula.trim())
  linhas.push(linha)
  return linhas.filter((l) => l.some((c) => c !== ''))
}

const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

// ——— Ler cada tipo de valor ———

/**
 * Datas como aparecem em planilhas: 07/12/2026, 07/12/26, 07/12 (ano de hoje),
 * 2026-12-07, 7-12-2026, "seg 07/12", e o número de série do Excel.
 */
export function lerData(texto: string, hoje: Dia): Dia | null {
  const t = texto.trim()
  if (!t) return null
  if (ehDia(t.slice(0, 10)) && /^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10)
  // série do Excel: dias desde 30/12/1899
  if (/^\d{5}(\.\d+)?$/.test(t)) {
    const n = Math.floor(Number(t))
    if (n > 20000 && n < 80000)
      return new Date(Date.UTC(1899, 11, 30 + n)).toISOString().slice(0, 10)
  }
  const m = /(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?/.exec(t)
  if (!m) return null
  const d = Number(m[1])
  const mes = Number(m[2])
  let ano = m[3] ? Number(m[3]) : Number(hoje.slice(0, 4))
  if (ano < 100) ano += 2000
  if (mes < 1 || mes > 12 || d < 1 || d > 31) return null
  const dia = `${ano}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  // 31/02 não existe: confere voltando pela data
  const volta = new Date(Date.UTC(ano, mes - 1, d)).toISOString().slice(0, 10)
  return volta === dia ? dia : null
}

/** "14:00", "14h", "14h30", "14:00:00", "2:30 PM". */
export function lerHora(texto: string): number | null {
  let t = texto.trim().toLowerCase().replace(/\s+/g, '')
  if (!t) return null
  const pm = /pm$/.test(t)
  t = t.replace(/[ap]m$/, '').replace(/^(\d{1,2}:\d{2}):\d{2}$/, '$1')
  const m = /^(\d{1,2})h(\d{2})?$/.exec(t)
  const v = m ? Number(m[1]) * 60 + Number(m[2] ?? 0) : lerHorario(t)
  if (v == null) return null
  return pm && v < 12 * 60 ? v + 12 * 60 : v
}

/** "14:00-15:30", "14h às 15h", "14:00 – 15:30". */
export function lerIntervalo(texto: string): { inicio: number; fim: number | null } | null {
  const partes = texto.split(/\s*(?:-|–|—|às|as|a|até|ate)\s*/i).filter(Boolean)
  const inicio = partes[0] ? lerHora(partes[0]) : null
  if (inicio == null) return null
  const fim = partes[1] ? lerHora(partes[1]) : null
  return { inicio, fim }
}

/** "1.234,56", "1234.56", "R$ 45,90", "-3", "20 pág.". */
export function lerNumero(texto: string): number | null {
  const sem = texto.replace(/r\$/gi, '').trim()
  const m = /^(-?[\d.,]*\d)\s*[a-zà-ú.%]*$/i.exec(sem)
  if (!m) return null
  let t = m[1]!
  const virgula = t.lastIndexOf(',')
  const ponto = t.lastIndexOf('.')
  if (virgula >= 0 && ponto >= 0)
    t = virgula > ponto ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '')
  else if (virgula >= 0) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

const SIM = new Set([
  'sim',
  's',
  'x',
  'true',
  'verdadeiro',
  '1',
  'yes',
  'y',
  'ok',
  '✓',
  '✔',
  'feito',
])
const NAO = new Set(['nao', 'n', 'false', 'falso', '0', 'no', '-', '✗', '✘'])

export function lerSimNao(texto: string): boolean | null {
  const t = normal(texto)
  if (SIM.has(t)) return true
  if (NAO.has(t)) return false
  return null
}

/** Duração de planilha: aceita também "1:30:00" (h:mm:ss). */
function lerDuracaoDaPlanilha(texto: string): number | null {
  const t = texto.trim().replace(/^(\d+:\d{2}):\d{2}$/, '$1')
  return lerDuracao(t)
}

/**
 * Valor de uma célula para um campo. Seleção cria a opção que não existir
 * (devolve a config nova). `null` com `erro` quando não deu para ler.
 */
export function lerValor(
  campo: Campo,
  texto: string,
  novoId: () => Id,
): { valor: Valor; config: ConfigCampo; erro?: string } {
  const c = campo.config
  const t = texto.trim()
  if (!t) return { valor: null, config: c }
  switch (c.tipo) {
    case 'texto':
      return { valor: t, config: c }
    case 'numero': {
      const n = lerNumero(t)
      return n == null
        ? { valor: null, config: c, erro: `"${t}" não é número` }
        : { valor: n, config: c }
    }
    case 'duracao': {
      const n = lerDuracaoDaPlanilha(t)
      return n == null
        ? { valor: null, config: c, erro: `"${t}" não é duração` }
        : { valor: n, config: c }
    }
    case 'horario': {
      const n = lerHora(t)
      return n == null
        ? { valor: null, config: c, erro: `"${t}" não é horário` }
        : { valor: n, config: c }
    }
    case 'simnao': {
      const b = lerSimNao(t)
      return b == null
        ? { valor: null, config: c, erro: `"${t}" não é sim ou não` }
        : { valor: b, config: c }
    }
    case 'avaliacao': {
      const estrelas = (t.match(/[★⭐]/g) ?? []).length
      const n = estrelas || lerNumero(t)
      return n == null || n < 0 || n > c.escala
        ? { valor: null, config: c, erro: `"${t}" não é nota de 0 a ${c.escala}` }
        : { valor: Math.round(n), config: c }
    }
    case 'selecao': {
      const r = adicionarOpcao(c, t, novoId)
      return r ? { valor: r.opcao.id, config: r.config } : { valor: null, config: c }
    }
    case 'multiselecao': {
      let config: ConfigCampo = c
      const ids: string[] = []
      for (const nome of t.split(/\s*[,;/|]\s*/).filter(Boolean)) {
        const r = adicionarOpcao(config, nome, novoId)
        if (r) {
          config = r.config
          if (!ids.includes(r.opcao.id)) ids.push(r.opcao.id)
        }
      }
      return { valor: ids, config }
    }
  }
}

// ——— Adivinhar ———

const NOMES_DATA = ['data', 'dia', 'date', 'quando']
const NOMES_INICIO = ['inicio', 'comeco', 'hora', 'hora inicio', 'hora de inicio', 'start', 'de']
const NOMES_FIM = ['fim', 'termino', 'final', 'hora fim', 'hora final', 'end', 'ate']
const NOMES_HORARIO = ['horario', 'periodo', 'hora/periodo', 'intervalo']

/** O tipo de campo que melhor descreve os valores de uma coluna. */
export function inferirTipo(valores: string[]): { tipo: TipoCampo; unidade?: string } {
  const v = valores.map((x) => x.trim()).filter(Boolean)
  if (!v.length) return { tipo: 'texto' }
  const todos = (f: (s: string) => boolean) => v.every(f)
  if (todos((s) => lerSimNao(s) != null) && !todos((s) => /^\d+$/.test(s)))
    return { tipo: 'simnao' }
  if (v.some((s) => /r\$/i.test(s)) && todos((s) => lerNumero(s) != null))
    return { tipo: 'numero', unidade: 'R$' }
  if (
    todos((s) =>
      /^\d+(:\d{2}){1,2}$|^\d+([.,]\d+)?\s*h(\d{1,2})?(min)?$|^\d+\s*min$/i.test(s.trim()),
    )
  )
    return { tipo: 'duracao' }
  if (todos((s) => lerNumero(s) != null)) return { tipo: 'numero' }
  const distintos = new Set(v.map(normal))
  if (distintos.size <= Math.max(2, Math.min(15, v.length / 2)) && v.every((s) => s.length <= 40))
    return { tipo: 'selecao' }
  return { tipo: 'texto' }
}

/** Para onde a coluna vai, pelo nome do cabeçalho e pelos valores. */
export function sugerirDestino(
  cabecalho: string,
  valores: string[],
  campos: Campo[],
  hoje: Dia,
  jaUsados: Destino[] = [],
): Destino {
  const n = normal(cabecalho)
  const usado = (t: Destino['tipo']) => jaUsados.some((d) => d.tipo === t)
  const campo = campos.find((c) => normal(c.nome) === n)
  if (campo && !jaUsados.some((d) => d.tipo === 'campo' && d.campoId === campo.id))
    return { tipo: 'campo', campoId: campo.id }
  const cheios = valores.filter((x) => x.trim())
  if (
    !usado('data') &&
    (NOMES_DATA.includes(n) || (cheios.length && cheios.every((x) => lerData(x, hoje))))
  )
    return { tipo: 'data' }
  if (
    !usado('horario') &&
    (NOMES_HORARIO.includes(n) ||
      (cheios.length &&
        cheios.every((x) => /\d.*(-|–|às|a).*\d/.test(x) && lerIntervalo(x)?.fim != null)))
  )
    return { tipo: 'horario' }
  if (!usado('inicio') && NOMES_INICIO.includes(n)) return { tipo: 'inicio' }
  if (!usado('fim') && NOMES_FIM.includes(n)) return { tipo: 'fim' }
  if (!cabecalho.trim() && !cheios.length) return { tipo: 'ignorar' }
  const t = inferirTipo(valores)
  return {
    tipo: 'novo',
    nome: cabecalho.trim() || 'Coluna',
    tipoCampo: t.tipo,
    ...(t.unidade ? { unidade: t.unidade } : {}),
  }
}

/** Parece cabeçalho: nenhuma célula é data e alguma tem letra. */
export function pareceCabecalho(linha: string[], hoje: Dia): boolean {
  return linha.some((c) => /[a-zà-ú]/i.test(c)) && !linha.some((c) => lerData(c, hoje))
}

// ——— Montar ———

/**
 * Transforma as linhas em entradas. `destinos` já sem "novo" (a aplicação cria
 * as colunas antes). Devolve também os campos cujas opções cresceram.
 */
export function montarImportacao(e: {
  linhas: string[][]
  /** número da primeira linha de `linhas` na planilha (para os problemas) */
  primeiraLinha: number
  destinos: Destino[]
  campos: Campo[]
  modo: ModoImportacao
  hoje: Dia
  novoId: () => Id
}): { linhas: LinhaImportada[]; campos: Campo[]; problemas: Problema[] } {
  const campos = new Map(e.campos.map((c) => [c.id, c]))
  const mudados = new Set<Id>()
  const linhas: LinhaImportada[] = []
  const problemas: Problema[] = []
  const iData = e.destinos.findIndex((d) => d.tipo === 'data')
  e.linhas.forEach((cels, i) => {
    const linha = e.primeiraLinha + i
    const dia = iData >= 0 ? lerData(cels[iData] ?? '', e.hoje) : null
    if (!dia) {
      problemas.push({
        linha,
        motivo: iData < 0 ? 'sem coluna de data' : `data "${cels[iData] ?? ''}" não reconhecida`,
      })
      return
    }
    let inicio: number | null = null
    let fim: number | null = null
    const valores: Valores = {}
    e.destinos.forEach((d, j) => {
      const t = cels[j] ?? ''
      if (!t.trim()) return
      if (d.tipo === 'inicio') inicio = lerHora(t)
      else if (d.tipo === 'fim') fim = lerHora(t)
      else if (d.tipo === 'horario') {
        const h = lerIntervalo(t)
        if (h) {
          inicio = h.inicio
          fim = h.fim
        }
      } else if (d.tipo === 'campo') {
        const campo = campos.get(d.campoId)
        if (!campo) return
        const r = lerValor(campo, t, e.novoId)
        if (r.erro) problemas.push({ linha, motivo: `${campo.nome}: ${r.erro}` })
        if (r.config !== campo.config) {
          campos.set(campo.id, { ...campo, config: r.config })
          mudados.add(campo.id)
        }
        if (r.valor != null && !(Array.isArray(r.valor) && !r.valor.length))
          valores[campo.id] = r.valor
      }
    })
    if (inicio != null && fim != null && fim <= inicio) fim = null
    const estado: EstadoEntrada =
      e.modo === 'auto' ? (dia < e.hoje ? 'realizada' : 'planejada') : e.modo
    linhas.push({ linha, dia, inicio, fim, estado, valores })
  })
  return {
    linhas,
    campos: [...mudados].map((id) => campos.get(id)!),
    problemas,
  }
}
