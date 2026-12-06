/**
 * Arruma itens com horário em colunas lado a lado quando se sobrepõem, como
 * numa agenda. Cada grupo de itens que se tocam divide a largura.
 */
export interface ItemNaGrade {
  id: string
  inicio: number
  fim: number
}

export interface Posicao {
  coluna: number
  colunas: number
}

export function arrumarNaGrade<T extends ItemNaGrade>(itens: T[]): Map<string, Posicao> {
  const ordenados = [...itens].sort((a, b) => a.inicio - b.inicio || b.fim - a.fim)
  const posicoes = new Map<string, Posicao>()
  let grupo: { item: T; coluna: number }[] = []
  let fimDoGrupo = -1
  const fecharGrupo = () => {
    const colunas = Math.max(1, ...grupo.map((g) => g.coluna + 1))
    for (const g of grupo) posicoes.set(g.item.id, { coluna: g.coluna, colunas })
    grupo = []
  }
  for (const item of ordenados) {
    if (item.inicio >= fimDoGrupo && grupo.length) fecharGrupo()
    const ocupadas = new Set(grupo.filter((g) => g.item.fim > item.inicio).map((g) => g.coluna))
    let coluna = 0
    while (ocupadas.has(coluna)) coluna++
    grupo.push({ item, coluna })
    fimDoGrupo = Math.max(fimDoGrupo, item.fim)
  }
  if (grupo.length) fecharGrupo()
  return posicoes
}

/** Os dias que cada visão mostra, a partir do dia de referência. */
export type Visao = 'dia' | 'dias' | 'semana' | 'mes'
