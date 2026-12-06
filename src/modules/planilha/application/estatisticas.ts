import { hoje as hojeSP, type Dia } from '@/shared/lib/datas'
import {
  revisaoDaSemana,
  serieDaMeta,
  type PontoDaMeta,
  type RevisaoDaSemana,
} from '../domain/estatisticas'
import type { Campo, Grupo, Meta } from '../domain/tipos'
import type { RepositoriosPlanilha } from './repositorios'

export interface MetaComSerie {
  meta: Meta
  grupo: Grupo
  campo: Campo
  serie: PontoDaMeta[]
}

/** As metas com a série de cada uma entre dois dias (gráficos, fase 5). */
export async function lerSeries(
  r: RepositoriosPlanilha,
  de: Dia,
  ate: Dia,
  hoje: Dia = hojeSP(),
): Promise<MetaComSerie[]> {
  const [grupos, campos, periodos, metas, folgas, inicio] = await Promise.all([
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.periodos.periodos(),
    r.periodos.metas(),
    r.periodos.folgas(),
    r.periodos.inicioDoHistorico(),
  ])
  const entradas = await r.entradas.entradas(inicio < de ? inicio : de, ate)
  // a mesma meta pode existir em vários períodos: junta pelo nome e pelo campo
  const porChave = new Map<string, MetaComSerie>()
  for (const meta of metas) {
    const grupo = grupos.find((g) => g.id === meta.grupoId)
    const campo = campos.find((c) => c.id === meta.campoId)
    if (!grupo || !campo) continue
    const serie = serieDaMeta({
      meta,
      periodos,
      entradas,
      folgas,
      de,
      ate,
      hoje,
      inicioDoHistorico: inicio,
    })
    const chave = `${meta.nome}:${meta.campoId}`
    const atual = porChave.get(chave)
    if (atual)
      atual.serie = [...atual.serie, ...serie].sort((a, b) => (a.inicio < b.inicio ? -1 : 1))
    else porChave.set(chave, { meta, grupo, campo, serie })
  }
  return [...porChave.values()].filter((m) => m.serie.length > 0)
}

export async function lerRevisao(
  r: RepositoriosPlanilha,
  dia: Dia,
  hoje: Dia = hojeSP(),
): Promise<RevisaoDaSemana> {
  const [grupos, campos, periodos, metas, folgas, inicio] = await Promise.all([
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.periodos.periodos(),
    r.periodos.metas(),
    r.periodos.folgas(),
    r.periodos.inicioDoHistorico(),
  ])
  const entradas = await r.entradas.entradas(inicio, dia > hoje ? dia : hoje)
  return revisaoDaSemana({
    metas,
    grupos,
    campos,
    periodos,
    entradas,
    folgas,
    dia,
    hoje,
    inicioDoHistorico: inicio,
  })
}
