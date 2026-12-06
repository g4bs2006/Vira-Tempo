/**
 * Atraso simulado dos adaptadores de exemplo, para os skeletons aparecerem.
 * Logo depois de uma escrita não há atraso: a resposta a um toque é imediata,
 * como será com o banco local (decisão 0001).
 */
let ultimaEscrita = 0

export function marcarEscrita() {
  ultimaEscrita = Date.now()
}

export function esperarLeitura(): Promise<void> {
  if (Date.now() - ultimaEscrita < 1500) return Promise.resolve()
  const ms = 300 + Math.random() * 500
  return new Promise((r) => setTimeout(r, ms))
}
