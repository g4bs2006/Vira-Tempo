import { TZDate } from '@date-fns/tz'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/** Fuso do app. Dia sem hora é sempre texto `AAAA-MM-DD`. */
export const FUSO = 'America/Sao_Paulo'

/** Dia sem hora, no formato `AAAA-MM-DD`. */
export type Dia = string

const PADRAO_DIA = /^(\d{4})-(\d{2})-(\d{2})$/

function partes(dia: Dia): [number, number, number] {
  const m = PADRAO_DIA.exec(dia)
  if (!m) throw new Error(`Dia inválido: ${dia}`)
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

function deUTC(ms: number): Dia {
  return new Date(ms).toISOString().slice(0, 10)
}

function emUTC(dia: Dia): number {
  const [a, m, d] = partes(dia)
  return Date.UTC(a, m - 1, d)
}

export function ehDia(texto: string): texto is Dia {
  return PADRAO_DIA.test(texto)
}

/** Hoje no fuso de São Paulo. */
export function hoje(agora: Date = new Date()): Dia {
  return format(new TZDate(agora, FUSO), 'yyyy-MM-dd')
}

/** Minutos desde a meia-noite, agora, no fuso de São Paulo. */
export function minutosAgora(agora: Date = new Date()): number {
  const z = new TZDate(agora, FUSO)
  return z.getHours() * 60 + z.getMinutes()
}

export function somarDias(dia: Dia, n: number): Dia {
  return deUTC(emUTC(dia) + n * 86_400_000)
}

/** 0 = domingo … 6 = sábado. */
export function diaDaSemana(dia: Dia): number {
  return new Date(emUTC(dia)).getUTCDay()
}

/** A semana começa no domingo. */
export function inicioDaSemana(dia: Dia): Dia {
  return somarDias(dia, -diaDaSemana(dia))
}

export function diferencaEmDias(de: Dia, ate: Dia): number {
  return Math.round((emUTC(ate) - emUTC(de)) / 86_400_000)
}

/** Todos os dias de `inicio` a `fim`, inclusive. */
export function intervaloDeDias(inicio: Dia, fim: Dia): Dia[] {
  const dias: Dia[] = []
  for (let d = inicio; d <= fim; d = somarDias(d, 1)) dias.push(d)
  return dias
}

/** Data local (meia-noite) para componentes de calendário. Só para exibir. */
export function diaParaData(dia: Dia): Date {
  const [a, m, d] = partes(dia)
  return new Date(a, m - 1, d)
}

export function dataParaDia(data: Date): Dia {
  return format(data, 'yyyy-MM-dd')
}

export function formatarDia(dia: Dia, padrao: string): string {
  return format(diaParaData(dia), padrao, { locale: ptBR })
}

/** "hoje", "ontem", "amanhã" ou o dia da semana com a data. */
export function nomeRelativoDoDia(dia: Dia, referencia: Dia): string {
  const dif = diferencaEmDias(referencia, dia)
  if (dif === 0) return 'Hoje'
  if (dif === -1) return 'Ontem'
  if (dif === 1) return 'Amanhã'
  return primeiraMaiuscula(formatarDia(dia, "EEEE, d 'de' MMM"))
}

export function primeiraMaiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export const NOMES_DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const

/** Primeiro dia do mês do dia. */
export function inicioDoMes(dia: Dia): Dia {
  return `${dia.slice(0, 8)}01`
}

/** Mesmo dia (ou o último possível) n meses depois. */
export function somarMeses(dia: Dia, n: number): Dia {
  const [a, m, d] = partes(dia)
  const total = a * 12 + (m - 1) + n
  const ano = Math.floor(total / 12)
  const mes = total % 12
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate()
  return deUTC(Date.UTC(ano, mes, Math.min(d, ultimo)))
}
