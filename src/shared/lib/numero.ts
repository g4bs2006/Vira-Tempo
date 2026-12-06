const formatadores = new Map<number, Intl.NumberFormat>()

export function formatarNumero(valor: number, casas = 0): string {
  let f = formatadores.get(casas)
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas })
    formatadores.set(casas, f)
  }
  return f.format(valor)
}

/** Aceita "12", "12,5" e "12.5". */
export function lerNumero(texto: string): number | null {
  const t = texto.trim().replace(/\s+/g, '').replace(',', '.')
  if (!t || !/^-?\d+(\.\d+)?$/.test(t)) return null
  return Number(t)
}
