import { CORES_OPCAO, type CorOpcao } from '@/shared/lib/cores'
import type { Dia } from '@/shared/lib/datas'
import type { ConfigCampo, Id, Meta, Opcao, Periodo, PoliticaSaldo, TipoCampo } from './tipos'

/**
 * Regras de editar no lugar (fase 2). Funções puras: as telas chamam os casos
 * de uso, que usam estas regras e gravam pelos repositórios.
 */

/**
 * Muda o valor de uma meta a partir de um dia, sem reescrever o passado: os
 * alvos anteriores continuam valendo nos dias anteriores, e o saldo desses
 * dias não muda (decisão 0002).
 */
export function mudarAlvo(meta: Meta, aPartirDe: Dia, valor: number): Meta {
  const anteriores = meta.alvos.filter((a) => a.aPartirDe < aPartirDe)
  const vigenteAntes = anteriores.at(-1)?.valor
  if (vigenteAntes === valor) return { ...meta, alvos: anteriores }
  return { ...meta, alvos: [...anteriores, { aPartirDe, valor }] }
}

/** Valor que vale hoje (o último alvo que já começou). */
export function alvoAtual(meta: Meta, hoje: Dia): number {
  let v = meta.alvos[0]?.valor ?? 0
  for (const a of meta.alvos) if (a.aPartirDe <= hoje) v = a.valor
  return v
}

/** Configuração inicial de um campo novo de cada tipo. */
export function configPadrao(tipo: TipoCampo): ConfigCampo {
  switch (tipo) {
    case 'numero':
      return { tipo, minimo: 0 }
    case 'selecao':
    case 'multiselecao':
      return { tipo, opcoes: [] }
    case 'avaliacao':
      return { tipo, escala: 5 }
    case 'texto':
      return { tipo }
    default:
      return { tipo }
  }
}

/** Próxima cor da paleta que ainda não foi usada (ou a menos usada). */
export function proximaCor(opcoes: Opcao[]): CorOpcao {
  const uso = new Map<CorOpcao, number>(CORES_OPCAO.map((c) => [c, 0]))
  for (const o of opcoes) uso.set(o.cor, (uso.get(o.cor) ?? 0) + 1)
  return [...uso.entries()].sort((a, b) => a[1] - b[1])[0]![0]
}

/** Acrescenta uma opção a um campo de seleção. Devolve a config nova e a opção. */
export function adicionarOpcao(
  config: ConfigCampo,
  nome: string,
  novoId: () => Id,
): { config: ConfigCampo; opcao: Opcao } | null {
  if (config.tipo !== 'selecao' && config.tipo !== 'multiselecao') return null
  const limpo = nome.trim()
  if (!limpo) return null
  const existente = config.opcoes.find(
    (o) => o.nome.toLocaleLowerCase('pt-BR') === limpo.toLocaleLowerCase('pt-BR'),
  )
  if (existente) return { config, opcao: existente }
  const opcao: Opcao = { id: novoId(), nome: limpo, cor: proximaCor(config.opcoes) }
  return { config: { ...config, opcoes: [...config.opcoes, opcao] }, opcao }
}

/** Quais agregações fazem sentido para um tipo de campo (plano, seção 8). */
export function agregacoesDoTipo(tipo: TipoCampo): ('soma' | 'contagem')[] {
  if (tipo === 'numero' || tipo === 'duracao') return ['soma', 'contagem']
  if (
    tipo === 'simnao' ||
    tipo === 'texto' ||
    tipo === 'selecao' ||
    tipo === 'multiselecao' ||
    tipo === 'avaliacao' ||
    tipo === 'horario'
  )
    return ['contagem']
  return ['contagem']
}

/** Meta com saldo só faz sentido em soma ou contagem; seleção serve de filtro. */
export function politicaPadrao(tipo: TipoCampo): PoliticaSaldo {
  return tipo === 'duracao' ? { tipo: 'divida', tetoPorOcorrencia: 120 } : { tipo: 'divida' }
}

/** O período nomeado (não excluído) que se sobrepõe ao candidato, se houver. */
export function periodoSobreposto(
  periodos: Periodo[],
  candidato: Pick<Periodo, 'id' | 'inicio' | 'fim' | 'padrao'>,
): Periodo | undefined {
  if (candidato.padrao || !candidato.inicio || !candidato.fim) return undefined
  return periodos.find(
    (p) =>
      !p.padrao &&
      p.id !== candidato.id &&
      p.inicio &&
      p.fim &&
      p.inicio <= candidato.fim! &&
      candidato.inicio! <= p.fim,
  )
}

export type ProblemaPeriodo = 'sem-nome' | 'sem-datas' | 'fim-antes' | { sobrepoe: string }

export function validarPeriodo(
  periodos: Periodo[],
  p: Pick<Periodo, 'id' | 'nome' | 'inicio' | 'fim' | 'padrao'>,
): ProblemaPeriodo | null {
  if (!p.nome.trim()) return 'sem-nome'
  if (p.padrao) return null
  if (!p.inicio || !p.fim) return 'sem-datas'
  if (p.fim < p.inicio) return 'fim-antes'
  const outro = periodoSobreposto(periodos, p)
  return outro ? { sobrepoe: outro.nome } : null
}

/**
 * Criar um período é duplicar o atual e ajustar (decisão 0003): copia os
 * grupos e as metas, com ids novos para o período e as metas.
 */
export function duplicarPeriodo(
  origem: Periodo,
  metas: Meta[],
  novo: { nome: string; inicio: Dia; fim: Dia },
  novoId: () => Id,
): { periodo: Periodo; metas: Meta[] } {
  const periodo: Periodo = {
    ...origem,
    id: novoId(),
    nome: novo.nome.trim(),
    padrao: false,
    inicio: novo.inicio,
    fim: novo.fim,
  }
  return {
    periodo,
    metas: metas
      .filter((m) => m.periodoId === origem.id)
      .map((m) => ({
        ...m,
        id: novoId(),
        periodoId: periodo.id,
        alvos: [{ aPartirDe: novo.inicio, valor: alvoAtual(m, novo.inicio) }],
      })),
  }
}
