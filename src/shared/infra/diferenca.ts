import type { Linha } from './nuvem'

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const objeto = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}

/**
 * O que mudou de uma versão da linha para outra, coluna a coluna (decisão
 * 0001: conflito por campo). Nas colunas-mapa (os valores planejados e
 * realizados de cada campo), vai só a chave que mudou; chave apagada vai como
 * null. Devolve null se nada mudou. O patch sempre leva id e espaco_id.
 */
export function diferenca(
  antes: Linha | undefined,
  depois: Linha,
  mapas: readonly string[] = [],
): Linha | null {
  if (!antes) return { ...depois }
  const patch: Linha = {}
  for (const [coluna, valor] of Object.entries(depois)) {
    if (coluna === 'id' || coluna === 'espaco_id') continue
    if (mapas.includes(coluna)) {
      const a = objeto(antes[coluna])
      const d = objeto(valor)
      const sub: Record<string, unknown> = {}
      for (const k of new Set([...Object.keys(a), ...Object.keys(d)])) {
        const novo = k in d ? d[k] : null
        if (!igual(a[k] ?? null, novo ?? null)) sub[k] = novo ?? null
      }
      if (Object.keys(sub).length) patch[coluna] = sub
    } else if (!igual(antes[coluna], valor)) {
      patch[coluna] = valor
    }
  }
  if (!Object.keys(patch).length) return null
  return { id: depois.id, espaco_id: depois.espaco_id, ...patch }
}

/** Aplica um patch numa linha, mesclando as colunas-mapa chave a chave. */
export function aplicarPatch(
  linha: Linha | undefined,
  patch: Linha,
  mapas: readonly string[] = [],
): Linha {
  const r: Linha = { ...(linha ?? {}) }
  for (const [coluna, valor] of Object.entries(patch)) {
    r[coluna] = mapas.includes(coluna) ? { ...objeto(r[coluna]), ...objeto(valor) } : valor
  }
  return r
}
