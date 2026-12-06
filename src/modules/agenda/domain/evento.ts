import type { Dia } from '@/shared/lib/datas'

/** Compromisso com horário. Não tem "feito". */
export interface Evento {
  id: string
  espacoId: string
  titulo: string
  dia: Dia
  /** Minutos desde a meia-noite. */
  inicio: number
  fim: number
  local?: string
}
