/** O que lembrar e quando. Uma configuração por espaço. */
export interface Lembretes {
  id: string
  espacoId: string
  /** Push antes de cada bloco planejado de hoje. */
  proximoBloco: boolean
  /** Minutos antes do início. */
  antecedencia: number
  /** Push à noite para Virar a ampulheta. */
  revisaoNoite: boolean
  /** Minutos desde a meia-noite (America/Sao_Paulo). */
  horaRevisao: number
}

export const ANTECEDENCIAS = [0, 5, 10, 15, 30] as const

export function lembretesPadrao(espacoId: string, id: string): Lembretes {
  return {
    id,
    espacoId,
    proximoBloco: false,
    antecedencia: 10,
    revisaoNoite: false,
    horaRevisao: 21 * 60 + 30,
  }
}

/** O que dizer sobre a antecedência. */
export function textoDaAntecedencia(min: number): string {
  return min === 0 ? 'na hora' : `${min} min antes`
}
