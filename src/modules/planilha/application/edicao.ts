import type { CorGrupo } from '@/shared/lib/cores'
import { hoje as hojeSP, inicioDaSemana, type Dia } from '@/shared/lib/datas'
import { novoId } from '@/shared/lib/id'
import {
  adicionarOpcao,
  configPadrao,
  duplicarPeriodo,
  mudarAlvo,
  validarPeriodo,
  type ProblemaPeriodo,
} from '../domain/edicao'
import { periodoDoDia } from '../domain/metas'
import type {
  Campo,
  ConfigCampo,
  Folga,
  Grupo,
  Id,
  Meta,
  Opcao,
  Periodo,
  TipoCampo,
  TipoGrupo,
} from '../domain/tipos'
import { garantirPeriodoPadrao } from './receitas'
import type { RepositoriosPlanilha } from './repositorios'

/**
 * Editar no lugar (fase 2). Cada ação de excluir devolve o que precisa para o
 * Desfazer; nada pede confirmação.
 */

// ——— Grupos ———

export async function criarGrupo(
  r: RepositoriosPlanilha,
  dados: { nome: string; icone: string; cor?: CorGrupo; tipo: TipoGrupo; dia: Dia },
): Promise<Grupo> {
  const [espaco, periodos] = await Promise.all([r.biblioteca.espaco(), r.periodos.periodos()])
  const grupo: Grupo = {
    id: novoId(),
    espacoId: espaco.id,
    nome: dados.nome.trim(),
    icone: dados.icone,
    ...(dados.cor ? { cor: dados.cor } : {}),
    tipo: dados.tipo,
    campoIds: [],
  }
  // Começa com um campo, para o grupo já servir: atividade conta tempo; ficha pergunta sim ou não.
  const primeiro: Campo =
    dados.tipo === 'repetivel'
      ? {
          id: novoId(),
          espacoId: espaco.id,
          grupoId: grupo.id,
          nome: 'Tempo',
          config: { tipo: 'duracao' },
          obrigatorio: true,
          padrao: { tipo: 'ultimo' },
        }
      : {
          id: novoId(),
          espacoId: espaco.id,
          grupoId: grupo.id,
          nome: 'Feito?',
          config: { tipo: 'simnao' },
          obrigatorio: false,
        }
  await r.biblioteca.salvarGrupo({ ...grupo, campoIds: [primeiro.id] })
  await r.biblioteca.salvarCampo(primeiro)
  await r.biblioteca.salvarGrupo({ ...grupo, campoIds: [primeiro.id] })
  // Entra no período do dia em que foi criado.
  const periodo = periodoDoDia(periodos, dados.dia)
  if (periodo && !periodo.grupoIds.includes(grupo.id))
    await r.periodos.salvarPeriodo({ ...periodo, grupoIds: [...periodo.grupoIds, grupo.id] })
  return { ...grupo, campoIds: [primeiro.id] }
}

export async function editarGrupo(
  r: RepositoriosPlanilha,
  grupo: Grupo,
  mudancas: Partial<Pick<Grupo, 'nome' | 'icone' | 'cor' | 'tipo' | 'campoIds'>>,
) {
  await r.biblioteca.salvarGrupo({
    ...grupo,
    ...mudancas,
    ...(mudancas.nome != null ? { nome: mudancas.nome.trim() } : {}),
  })
}

/**
 * Tirar o grupo do período do dia: some da planilha, os dados ficam
 * (decisão 0003). Devolve o período como era, para o Desfazer.
 */
export async function tirarGrupoDoPeriodo(
  r: RepositoriosPlanilha,
  grupoId: Id,
  dia: Dia,
): Promise<Periodo | null> {
  const periodo = periodoDoDia(await r.periodos.periodos(), dia)
  if (!periodo) return null
  await r.periodos.salvarPeriodo({
    ...periodo,
    grupoIds: periodo.grupoIds.filter((id) => id !== grupoId),
  })
  return periodo
}

/** O que "Deixar de acompanhar" mudou, para o Desfazer. */
export interface Parada {
  periodos: Periodo[]
  metaIds: Id[]
}

/**
 * Deixar de acompanhar um grupo: sai de todos os períodos e as metas dele
 * deixam de valer. Nada do que foi registrado é apagado (decisão 0003).
 */
export async function deixarDeAcompanhar(r: RepositoriosPlanilha, grupoId: Id): Promise<Parada> {
  const [periodos, metas] = await Promise.all([r.periodos.periodos(), r.periodos.metas()])
  const afetados = periodos.filter((p) => p.grupoIds.includes(grupoId))
  for (const p of afetados)
    await r.periodos.salvarPeriodo({ ...p, grupoIds: p.grupoIds.filter((id) => id !== grupoId) })
  const doGrupo = metas.filter((m) => m.grupoId === grupoId)
  for (const m of doGrupo) await r.periodos.excluirMeta(m.id)
  return { periodos: afetados, metaIds: doGrupo.map((m) => m.id) }
}

export async function desfazerParada(r: RepositoriosPlanilha, parada: Parada) {
  for (const p of parada.periodos) await r.periodos.salvarPeriodo(p)
  for (const id of parada.metaIds) await r.periodos.restaurarMeta(id)
}

/** Voltar a acompanhar: entra no período do dia (as metas antigas não voltam sozinhas). */
export async function acompanharDeNovo(r: RepositoriosPlanilha, grupoId: Id, dia: Dia) {
  const periodo = periodoDoDia(await r.periodos.periodos(), dia)
  if (!periodo || periodo.grupoIds.includes(grupoId)) return
  await r.periodos.salvarPeriodo({ ...periodo, grupoIds: [...periodo.grupoIds, grupoId] })
}

export async function voltarPeriodo(r: RepositoriosPlanilha, periodo: Periodo) {
  await r.periodos.salvarPeriodo(periodo)
}

// ——— Campos (colunas) ———

export async function criarCampo(
  r: RepositoriosPlanilha,
  grupo: Grupo,
  dados: { nome: string; tipo: TipoCampo },
): Promise<Campo> {
  const espaco = await r.biblioteca.espaco()
  const campo: Campo = {
    id: novoId(),
    espacoId: espaco.id,
    grupoId: grupo.id,
    nome: dados.nome.trim(),
    config: configPadrao(dados.tipo),
    obrigatorio: false,
    ...(dados.tipo === 'selecao' || dados.tipo === 'multiselecao'
      ? { padrao: { tipo: 'ultimo' as const } }
      : {}),
  }
  await r.biblioteca.salvarCampo(campo)
  await r.biblioteca.salvarGrupo({ ...grupo, campoIds: [...grupo.campoIds, campo.id] })
  return campo
}

export async function editarCampo(
  r: RepositoriosPlanilha,
  campo: Campo,
  mudancas: Partial<Pick<Campo, 'nome' | 'config' | 'obrigatorio' | 'padrao'>>,
) {
  const novo: Campo = { ...campo, ...mudancas }
  if (mudancas.nome != null) novo.nome = mudancas.nome.trim()
  if ('padrao' in mudancas && mudancas.padrao == null) delete novo.padrao
  await r.biblioteca.salvarCampo(novo)
}

/** Some da planilha; os valores já registrados ficam guardados. */
export async function excluirCampo(r: RepositoriosPlanilha, id: Id) {
  await r.biblioteca.excluirCampo(id)
}

export async function restaurarCampo(r: RepositoriosPlanilha, id: Id) {
  await r.biblioteca.restaurarCampo(id)
}

/** "Criar 'Química'" direto no seletor. Devolve a opção (nova ou a que já existia). */
export async function criarOpcao(
  r: RepositoriosPlanilha,
  campoVisto: Campo,
  nome: string,
): Promise<Opcao | null> {
  // relê o campo: a tela pode estar com uma versão antiga (outra opção recém-criada)
  const campo = (await r.biblioteca.campos()).find((c) => c.id === campoVisto.id) ?? campoVisto
  const resultado = adicionarOpcao(campo.config, nome, novoId)
  if (!resultado) return null
  if (resultado.config !== campo.config)
    await r.biblioteca.salvarCampo({ ...campo, config: resultado.config })
  return resultado.opcao
}

export async function editarConfig(r: RepositoriosPlanilha, campo: Campo, config: ConfigCampo) {
  await r.biblioteca.salvarCampo({ ...campo, config })
}

// ——— Metas ———

export async function salvarMetaEditada(
  r: RepositoriosPlanilha,
  meta: Meta,
  mudancas: {
    nome?: string
    valor?: number
    diasDaSemana?: number[]
    frequencia?: Meta['frequencia']
    politica?: Meta['politica']
    /** De quem é a meta; null = da turma (decisão 0013). */
    pessoaId?: Id | null
    sentido?: Meta['sentido']
  },
  hoje: Dia = hojeSP(),
) {
  let m: Meta = { ...meta }
  if (mudancas.pessoaId !== undefined) m.pessoaId = mudancas.pessoaId
  if (mudancas.nome != null) m.nome = mudancas.nome.trim()
  if (mudancas.diasDaSemana) m.diasDaSemana = [...mudancas.diasDaSemana].sort()
  if (mudancas.frequencia) m.frequencia = mudancas.frequencia
  if (mudancas.politica) m.politica = mudancas.politica
  if (mudancas.sentido) m.sentido = mudancas.sentido
  // o valor novo vale de hoje em diante (semanal: desde o domingo desta semana);
  // o passado continua com o antigo
  if (mudancas.valor != null)
    m = mudarAlvo(m, m.frequencia === 'semana' ? inicioDaSemana(hoje) : hoje, mudancas.valor)
  await r.periodos.salvarMeta(m)
}

export async function criarMeta(
  r: RepositoriosPlanilha,
  dados: Omit<Meta, 'id' | 'espacoId' | 'periodoId' | 'alvos'> & { valor: number; dia: Dia },
): Promise<Meta | null> {
  const [espaco, periodos] = await Promise.all([r.biblioteca.espaco(), r.periodos.periodos()])
  const periodo = periodoDoDia(periodos, dados.dia)
  if (!periodo) return null
  const { valor, dia, ...resto } = dados
  const meta: Meta = {
    ...resto,
    id: novoId(),
    espacoId: espaco.id,
    periodoId: periodo.id,
    alvos: [{ aPartirDe: periodo.inicio ?? dia, valor }],
  }
  await r.periodos.salvarMeta(meta)
  return meta
}

/** Nova ordem das metas (as de `ids`, nessa sequência). Só grava as que mudaram. */
export async function reordenarMetas(r: RepositoriosPlanilha, ids: Id[]) {
  const metas = await r.periodos.metas()
  for (const [i, id] of ids.entries()) {
    const m = metas.find((x) => x.id === id)
    if (m && m.ordem !== i) await r.periodos.salvarMeta({ ...m, ordem: i })
  }
}

export async function excluirMeta(r: RepositoriosPlanilha, id: Id) {
  await r.periodos.excluirMeta(id)
}

export async function restaurarMeta(r: RepositoriosPlanilha, id: Id) {
  await r.periodos.restaurarMeta(id)
}

// ——— Períodos ———

export async function criarPeriodo(
  r: RepositoriosPlanilha,
  dados: { nome: string; inicio: Dia; fim: Dia; copiarDe: Id },
): Promise<{ ok: true; periodo: Periodo } | { ok: false; problema: ProblemaPeriodo }> {
  const [periodos, metas] = await Promise.all([r.periodos.periodos(), r.periodos.metas()])
  const problema = validarPeriodo(periodos, {
    id: '',
    nome: dados.nome,
    inicio: dados.inicio,
    fim: dados.fim,
    padrao: false,
  })
  if (problema) return { ok: false, problema }
  // sem nenhum período ainda (conta vazia): o padrão nasce agora, sem grupos
  const origem =
    periodos.find((p) => p.id === dados.copiarDe) ??
    periodos.find((p) => p.padrao) ??
    (await garantirPeriodoPadrao(r))
  const novo = duplicarPeriodo(origem, metas, dados, novoId)
  await r.periodos.salvarPeriodo(novo.periodo)
  for (const m of novo.metas) await r.periodos.salvarMeta(m)
  return { ok: true, periodo: novo.periodo }
}

export async function editarPeriodo(
  r: RepositoriosPlanilha,
  periodo: Periodo,
  mudancas: Partial<Pick<Periodo, 'nome' | 'inicio' | 'fim' | 'grupoIds'>>,
): Promise<{ ok: true } | { ok: false; problema: ProblemaPeriodo }> {
  const novo = { ...periodo, ...mudancas }
  const problema = validarPeriodo(await r.periodos.periodos(), novo)
  if (problema) return { ok: false, problema }
  await r.periodos.salvarPeriodo({ ...novo, nome: novo.nome.trim() })
  return { ok: true }
}

/** Mudar um período não apaga dados (0003): os dias voltam para o padrão. */
export async function excluirPeriodo(r: RepositoriosPlanilha, id: Id) {
  await r.periodos.excluirPeriodo(id)
}

export async function restaurarPeriodo(r: RepositoriosPlanilha, id: Id) {
  await r.periodos.restaurarPeriodo(id)
}

export function textoDoProblema(p: ProblemaPeriodo): string {
  if (p === 'sem-nome') return 'Dê um nome ao período.'
  if (p === 'sem-datas') return 'Escolha o início e o fim.'
  if (p === 'fim-antes') return 'O fim vem antes do início.'
  return `Essas datas se sobrepõem às do período ${p.sobrepoe}.`
}

// ——— Folga ———

/** Liga ou desliga a folga do dia. Devolve a folga desligada, para o Desfazer. */
export async function alternarFolga(
  r: RepositoriosPlanilha,
  dia: Dia,
  motivo?: string,
  /** Num espaço compartilhado, a folga é de quem tirou (decisão 0013). */
  pessoaId?: Id,
): Promise<{ ligada: boolean; folga: Folga }> {
  const [espaco, folgas] = await Promise.all([r.biblioteca.espaco(), r.periodos.folgas()])
  const existente = folgas.find((f) => f.dia === dia && (!f.pessoaId || f.pessoaId === pessoaId))
  if (existente) {
    await r.periodos.excluirFolga(existente.id)
    return { ligada: false, folga: existente }
  }
  const folga: Folga = {
    id: novoId(),
    espacoId: espaco.id,
    dia,
    ...(motivo ? { motivo } : {}),
    ...(pessoaId ? { pessoaId } : {}),
  }
  await r.periodos.salvarFolga(folga)
  return { ligada: true, folga }
}

export async function voltarFolga(r: RepositoriosPlanilha, folga: Folga, ligada: boolean) {
  if (ligada) await r.periodos.excluirFolga(folga.id)
  else await r.periodos.salvarFolga(folga)
}
