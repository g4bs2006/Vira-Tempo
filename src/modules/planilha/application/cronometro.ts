import { hoje as hojeSP, minutosAgora, somarDias } from '@/shared/lib/datas'
import { novoId } from '@/shared/lib/id'
import { fecharCronometro } from '../domain/cronometro'
import { valoresPadrao } from '../domain/padroes'
import type { Entrada, Grupo, Id } from '../domain/tipos'
import type { RepositoriosPlanilha } from './repositorios'

export interface CronometroRodando {
  entrada: Entrada
  grupo: Grupo
}

/** O cronômetro que está rodando (no máximo um). */
export async function lerCronometro(r: RepositoriosPlanilha): Promise<CronometroRodando | null> {
  const hoje = hojeSP()
  const [entradas, grupos] = await Promise.all([
    r.entradas.entradas(somarDias(hoje, -3), hoje),
    r.biblioteca.grupos(),
  ])
  const entrada = entradas.find((e) => e.cronometroDesde)
  const grupo = entrada && grupos.find((g) => g.id === entrada.grupoId)
  return entrada && grupo ? { entrada, grupo } : null
}

/** Para e salva o tempo. Devolve a entrada como era, para o Desfazer. */
export async function pararCronometro(
  r: RepositoriosPlanilha,
  entrada: Entrada,
  agora = Date.now(),
): Promise<Entrada> {
  const [grupos, campos] = await Promise.all([r.biblioteca.grupos(), r.biblioteca.campos()])
  const grupo = grupos.find((g) => g.id === entrada.grupoId)
  if (!grupo) return entrada
  await r.entradas.salvar(
    fecharCronometro(entrada, grupo, new Map(campos.map((c) => [c.id, c])), agora),
  )
  return entrada
}

/**
 * Começar: num bloco planejado, ou num grupo (cria a sessão com os valores
 * padrão). Se outro cronômetro estiver rodando, ele para e é salvo antes.
 */
export async function comecarCronometro(
  r: RepositoriosPlanilha,
  alvo: { entrada: Entrada } | { grupoId: Id },
  agora = Date.now(),
): Promise<Entrada> {
  const rodando = await lerCronometro(r)
  if (rodando && !('entrada' in alvo && alvo.entrada.id === rodando.entrada.id))
    await pararCronometro(r, rodando.entrada, agora)
  if ('entrada' in alvo) {
    const e = { ...alvo.entrada, cronometroDesde: agora }
    await r.entradas.salvar(e)
    return e
  }
  const [espaco, grupos, campos, recentes] = await Promise.all([
    r.biblioteca.espaco(),
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.entradas.recentes(alvo.grupoId, 20),
  ])
  const grupo = grupos.find((g) => g.id === alvo.grupoId)
  const valores = grupo ? valoresPadrao(grupo, campos, recentes) : {}
  const e: Entrada = {
    id: novoId(),
    espacoId: espaco.id,
    grupoId: alvo.grupoId,
    dia: hojeSP(new Date(agora)),
    estado: 'planejada',
    planejado: valores,
    realizado: {},
    inicio: minutosAgora(new Date(agora)),
    fim: null,
    excluida: false,
    criadaEm: agora,
    cronometroDesde: agora,
  }
  await r.entradas.salvar(e)
  return e
}

/** Descartar: o bloco volta a ser só planejado; a sessão criada pelo cronômetro some. */
export async function descartarCronometro(
  r: RepositoriosPlanilha,
  entrada: Entrada,
): Promise<void> {
  const criadaPeloCronometro =
    entrada.cronometroDesde != null && entrada.criadaEm >= entrada.cronometroDesde - 2000
  if (criadaPeloCronometro) await r.entradas.excluir(entrada.id)
  else await r.entradas.salvar({ ...entrada, cronometroDesde: null })
}
