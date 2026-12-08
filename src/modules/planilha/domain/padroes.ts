import type { Campo, Entrada, Grupo, Valores } from './tipos'
import { vazio } from './valores'

/**
 * Valores que já vêm preenchidos ao registrar: o padrão fixo do campo, ou o
 * último valor usado (das entradas realizadas mais recentes do grupo).
 */
export function valoresPadrao(grupo: Grupo, campos: Campo[], recentes: Entrada[]): Valores {
  const valores: Valores = {}
  const ordenadas = [...recentes]
    .filter((e) => e.grupoId === grupo.id && !e.excluida && e.estado === 'realizada')
    .sort((a, b) => (a.dia === b.dia ? b.criadaEm - a.criadaEm : a.dia < b.dia ? 1 : -1))
  for (const id of grupo.campoIds) {
    const campo = campos.find((c) => c.id === id)
    if (!campo?.padrao) continue
    if (campo.padrao.tipo === 'fixo') {
      valores[id] = campo.padrao.valor
      continue
    }
    for (const e of ordenadas) {
      const v = e.realizado[id]
      if (!vazio(v)) {
        valores[id] = v ?? null
        break
      }
    }
  }
  return valores
}

/** Próximo bloco planejado do dia: o primeiro que ainda não começou, ou o mais antigo em aberto. */
/** Os blocos em aberto que vêm depois do próximo, na ordem do dia. */
export function blocosSeguintes(entradas: Entrada[], agora: number): Entrada[] {
  const proximo = proximoBloco(entradas, agora)
  if (!proximo) return []
  const abertas = entradas
    .filter((e) => e.estado === 'planejada' && !e.excluida)
    .sort((a, b) => (a.inicio ?? 1440) - (b.inicio ?? 1440))
  return abertas.slice(abertas.indexOf(proximo) + 1)
}

export function proximoBloco(entradas: Entrada[], agora: number): Entrada | undefined {
  const abertas = entradas
    .filter((e) => e.estado === 'planejada' && !e.excluida)
    .sort((a, b) => (a.inicio ?? 1440) - (b.inicio ?? 1440))
  return abertas.find((e) => (e.fim ?? e.inicio ?? 1440) >= agora) ?? abertas[0]
}
