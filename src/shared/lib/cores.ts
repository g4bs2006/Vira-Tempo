/** Paleta fixa para opções de seleção, igual nos dois temas. */
export const CORES_OPCAO = [
  'azul',
  'verde',
  'amarelo',
  'roxo',
  'rosa',
  'laranja',
  'menta',
  'cinza',
] as const

export type CorOpcao = (typeof CORES_OPCAO)[number]

/**
 * Cores dos grupos (decisão 0012): cada uma tem três tons por tema — fundo
 * pastel, marca e texto —, em tokens `--grupo-<cor>-*`.
 */
export const CORES_GRUPO = [
  'lavanda',
  'azul',
  'menta',
  'salvia',
  'amarelo',
  'pessego',
  'rosa',
  'indigo',
] as const

export type CorGrupo = (typeof CORES_GRUPO)[number]

export const NOMES_CORES_GRUPO: Record<CorGrupo, string> = {
  lavanda: 'Lavanda',
  azul: 'Azul',
  menta: 'Menta',
  salvia: 'Sálvia',
  amarelo: 'Amarelo',
  pessego: 'Pêssego',
  rosa: 'Rosa',
  indigo: 'Índigo',
}

const POR_ICONE: Record<string, CorGrupo> = {
  livro: 'azul',
  trabalho: 'lavanda',
  codigo: 'lavanda',
  haltere: 'rosa',
  corrida: 'rosa',
  bicicleta: 'rosa',
  marcador: 'pessego',
  salada: 'salvia',
  planta: 'salvia',
  lua: 'indigo',
  copo: 'menta',
  sorriso: 'amarelo',
  casa: 'amarelo',
  brilho: 'salvia',
  idioma: 'azul',
  musica: 'pessego',
  arte: 'pessego',
  remedio: 'menta',
  coracao: 'rosa',
  dinheiro: 'amarelo',
  cafe: 'pessego',
  cerebro: 'indigo',
  pet: 'amarelo',
}

/** A cor de um grupo: a escolhida, ou uma que combina com o ícone. */
export function corDoGrupo(g: { id: string; icone: string; cor?: CorGrupo | null }): CorGrupo {
  if (g.cor && (CORES_GRUPO as readonly string[]).includes(g.cor)) return g.cor
  const doIcone = POR_ICONE[g.icone]
  if (doIcone) return doIcone
  let h = 0
  for (const c of g.id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return CORES_GRUPO[h % CORES_GRUPO.length]!
}
