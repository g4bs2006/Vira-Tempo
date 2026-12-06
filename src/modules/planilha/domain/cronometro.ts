import { minutosAgora } from '@/shared/lib/datas'
import type { Campo, Entrada, Grupo } from './tipos'

/** Minutos inteiros desde o início (pelo menos 1). */
export function minutosDecorridos(desde: number, agora: number): number {
  return Math.max(1, Math.round((agora - desde) / 60_000))
}

/** "1:05:09" ou "12:09". */
export function textoDoCronometro(desde: number, agora: number): string {
  const s = Math.max(0, Math.floor((agora - desde) / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const seg = s % 60
  const dois = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${dois(m)}:${dois(seg)}` : `${dois(m)}:${dois(seg)}`
}

/**
 * Parar o cronômetro: a entrada vira realizada, com o planejado copiado, o
 * primeiro campo de duração com o tempo que passou, e o horário real.
 */
export function fecharCronometro(
  entrada: Entrada,
  grupo: Grupo,
  campos: Map<string, Campo>,
  agora: number,
): Entrada {
  const desde = entrada.cronometroDesde ?? agora
  const minutos = minutosDecorridos(desde, agora)
  const realizado = { ...entrada.planejado }
  const duracao = grupo.campoIds
    .map((id) => campos.get(id))
    .find((c) => c?.config.tipo === 'duracao')
  if (duracao) realizado[duracao.id] = minutos
  const inicio = minutosAgora(new Date(desde))
  return {
    ...entrada,
    estado: 'realizada',
    realizado,
    inicio,
    fim: inicio + minutos,
    cronometroDesde: null,
  }
}
