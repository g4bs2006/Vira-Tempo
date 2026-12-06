/**
 * Horário é guardado em minutos desde a meia-noite. Aceita "1430", "14h30",
 * "14:30", "14h", "9", "930".
 */
export function lerHorario(texto: string): number | null {
  const t = texto.trim().toLowerCase().replace(/\s+/g, '')
  if (!t) return null
  let h: number
  let m: number
  let r = /^(\d{1,2})(?:h|:)(\d{2})?$/.exec(t)
  if (r) {
    h = Number(r[1])
    m = Number(r[2] ?? 0)
  } else if ((r = /^(\d{1,2})$/.exec(t))) {
    h = Number(r[1])
    m = 0
  } else if ((r = /^(\d{1,2})(\d{2})$/.exec(t))) {
    h = Number(r[1])
    m = Number(r[2])
  } else return null
  if (h > 23 || m > 59) return null
  return h * 60 + m
}

export function formatarHorario(minutos: number): string {
  const total = ((Math.round(minutos) % 1440) + 1440) % 1440
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Horários sugeridos na lista, de 15 em 15 minutos. */
export const HORARIOS_SUGERIDOS: number[] = Array.from({ length: 96 }, (_, i) => i * 15)
