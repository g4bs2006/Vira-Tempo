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
