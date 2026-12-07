import type { CorGrupo } from '@/shared/lib/cores'
import type { Dia } from '@/shared/lib/datas'
import { novoId } from '@/shared/lib/id'
import { periodoDoDia } from '../domain/metas'
import type { CampoDeReceita, MetaDeReceita, Receita } from '../domain/receitas'
import type { Campo, ConfigCampo, Grupo, Meta, Periodo } from '../domain/tipos'
import type { RepositoriosPlanilha } from './repositorios'

/** A proposta do assistente depois dos ajustes do usuário. */
export interface ReceitaAjustada {
  receita: Receita
  nome: string
  icone: string
  cor: CorGrupo
  campos: CampoDeReceita[]
  meta: MetaDeReceita | null
  /** "Vale só para as Férias ou para sempre?" */
  onde: 'periodo' | 'sempre'
}

export function ajustarReceita(receita: Receita): ReceitaAjustada {
  return {
    receita,
    nome: receita.nome,
    icone: receita.icone,
    cor: receita.cor,
    campos: receita.campos,
    meta: receita.meta ?? null,
    onde: 'sempre',
  }
}

function novasOpcoes(config: ConfigCampo): ConfigCampo {
  if (config.tipo !== 'selecao' && config.tipo !== 'multiselecao') return config
  return { ...config, opcoes: config.opcoes.map((o) => ({ ...o, id: novoId() })) }
}

/** Garante o período padrão (decisão 0003: sempre existe um). */
export async function garantirPeriodoPadrao(r: RepositoriosPlanilha): Promise<Periodo> {
  const periodos = await r.periodos.periodos()
  const existente = periodos.find((p) => p.padrao)
  if (existente) return existente
  const espaco = await r.biblioteca.espaco()
  const padrao: Periodo = {
    id: novoId(),
    espacoId: espaco.id,
    nome: 'Padrão',
    padrao: true,
    inicio: null,
    fim: null,
    grupoIds: [],
  }
  await r.periodos.salvarPeriodo(padrao)
  return padrao
}

/**
 * Cria o grupo, as colunas e a meta de uma receita. "Sempre" liga o grupo (e
 * a meta) em todos os períodos; "período" só no período do dia.
 */
export async function aplicarReceita(
  r: RepositoriosPlanilha,
  a: ReceitaAjustada,
  dia: Dia,
): Promise<Grupo> {
  const espaco = await r.biblioteca.espaco()
  await garantirPeriodoPadrao(r)
  const periodos = await r.periodos.periodos()
  const alvos =
    a.onde === 'sempre' ? periodos : [periodoDoDia(periodos, dia)].filter((p): p is Periodo => !!p)

  const grupo: Grupo = {
    id: novoId(),
    espacoId: espaco.id,
    nome: a.nome.trim() || a.receita.nome,
    icone: a.icone,
    cor: a.cor,
    tipo: a.receita.tipo,
    campoIds: [],
  }
  const campos: Campo[] = a.campos.map((c) => ({
    id: novoId(),
    espacoId: espaco.id,
    grupoId: grupo.id,
    nome: c.nome,
    config: novasOpcoes(c.config),
    obrigatorio: !!c.obrigatorio,
    ...(c.padrao ? { padrao: c.padrao } : {}),
  }))
  grupo.campoIds = campos.map((c) => c.id)
  await r.biblioteca.salvarGrupo(grupo)
  for (const c of campos) await r.biblioteca.salvarCampo(c)
  await r.biblioteca.salvarGrupo(grupo)

  for (const p of alvos) {
    if (!p.grupoIds.includes(grupo.id))
      await r.periodos.salvarPeriodo({ ...p, grupoIds: [...p.grupoIds, grupo.id] })
    const campoDaMeta = a.meta ? campos[a.meta.campo] : undefined
    if (a.meta && campoDaMeta) {
      const meta: Meta = {
        id: novoId(),
        espacoId: espaco.id,
        periodoId: p.id,
        nome: a.meta.nome,
        grupoId: grupo.id,
        campoId: campoDaMeta.id,
        agregacao: a.meta.agregacao,
        alvos: [{ aPartirDe: p.inicio ?? dia, valor: a.meta.valor }],
        frequencia: a.meta.frequencia,
        diasDaSemana: a.meta.diasDaSemana,
        politica: a.meta.politica,
      }
      await r.periodos.salvarMeta(meta)
    }
  }
  return grupo
}

/** O primeiro uso (jornada 4.1): receitas escolhidas e, se houver, um período especial. */
export async function comecarEspaco(
  r: RepositoriosPlanilha,
  dados: {
    receitas: ReceitaAjustada[]
    saldoLigado: boolean
    periodo?: { nome: string; inicio: Dia; fim: Dia }
    dia: Dia
  },
) {
  const padrao = await garantirPeriodoPadrao(r)
  if (dados.periodo?.nome.trim()) {
    const espaco = await r.biblioteca.espaco()
    await r.periodos.salvarPeriodo({
      id: novoId(),
      espacoId: espaco.id,
      nome: dados.periodo.nome.trim(),
      padrao: false,
      inicio: dados.periodo.inicio,
      fim: dados.periodo.fim,
      grupoIds: [],
    })
  }
  for (const a of dados.receitas) {
    const meta =
      a.meta && !dados.saldoLigado ? { ...a.meta, politica: { tipo: 'sem' as const } } : a.meta
    await aplicarReceita(r, { ...a, meta, onde: 'sempre' }, dados.dia)
  }
  return padrao
}
