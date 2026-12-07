/** Até quanto um número sozinho é lido como horas ("2" = 2h; "45" = 45min). */
export const HORAS_ATE = 12

/**
 * Duração é guardada em minutos. Aceita "1h30", "1h", "90min", "1:30",
 * "1,5h" e número puro: até 12 são horas, acima são minutos; com vírgula, horas.
 */
export function lerDuracao(texto: string): number | null {
  const t = texto.trim().toLowerCase().replace(/\s+/g, '')
  if (!t) return null
  let m = /^(\d+)h(\d{1,2})?(?:min|m)?$/.exec(t)
  if (m) return Number(m[1]) * 60 + Number(m[2] ?? 0)
  m = /^(\d+):(\d{1,2})$/.exec(t)
  if (m) return Number(m[1]) * 60 + Number(m[2])
  m = /^(\d+)(?:min|m)$/.exec(t)
  if (m) return Number(m[1])
  m = /^(\d+[.,]\d+)h?$/.exec(t)
  if (m) return Math.round(Number(m[1]!.replace(',', '.')) * 60)
  m = /^(\d+)$/.exec(t)
  if (m) {
    const n = Number(m[1])
    return n > 0 && n <= HORAS_ATE ? n * 60 : n
  }
  return null
}

/** 240 → "4h", 90 → "1h30", 45 → "45min". */
export function formatarDuracao(minutos: number): string {
  const sinal = minutos < 0 ? '−' : ''
  const total = Math.round(Math.abs(minutos))
  const h = Math.floor(total / 60)
  const min = total % 60
  if (h === 0) return `${sinal}${min}min`
  if (min === 0) return `${sinal}${h}h`
  return `${sinal}${h}h${String(min).padStart(2, '0')}`
}
