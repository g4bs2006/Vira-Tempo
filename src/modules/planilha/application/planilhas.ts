import type { Dia } from '@/shared/lib/datas'
import { novoId } from '@/shared/lib/id'
import {
  montarImportacao,
  type Destino,
  type ModoImportacao,
  type Problema,
} from '../domain/importacao'
import type { Campo, Entrada, Grupo, Id } from '../domain/tipos'
import type { RepositoriosPlanilha } from './repositorios'
import { criarCampo } from './edicao'

// Módulo Planilhas: um grupo inteiro como planilha, uma linha por registro,
// e importar a planilha que a pessoa já tem.

export interface PlanilhaDoGrupo {
  grupo: Grupo
  campos: Campo[]
  /** Do mais antigo para o mais novo; no mesmo dia, pelo horário. */
  entradas: Entrada[]
}

export async function lerPlanilhaDoGrupo(
  r: RepositoriosPlanilha,
  grupoId: Id,
  de: Dia,
  ate: Dia,
): Promise<PlanilhaDoGrupo | null> {
  const [grupos, campos, entradas] = await Promise.all([
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.entradas.entradas(de, ate),
  ])
  const grupo = grupos.find((g) => g.id === grupoId)
  if (!grupo) return null
  const porId = new Map(campos.map((c) => [c.id, c]))
  return {
    grupo,
    campos: grupo.campoIds.map((id) => porId.get(id)).filter((c): c is Campo => !!c),
    entradas: entradas
      .filter((e) => e.grupoId === grupoId)
      .sort(
        (a, b) =>
          a.dia.localeCompare(b.dia) ||
          (a.inicio ?? 1440) - (b.inicio ?? 1440) ||
          a.criadaEm - b.criadaEm,
      ),
  }
}

/** Levar uma linha para outro dia (o horário fica). */
export async function mudarDiaDaEntrada(r: RepositoriosPlanilha, e: Entrada, dia: Dia) {
  if (dia !== e.dia) await r.entradas.salvar({ ...e, dia })
}

export interface ResultadoImportacao {
  /** Entradas criadas (para o Desfazer). */
  criadas: Id[]
  /** Colunas criadas na hora. */
  colunasNovas: Id[]
  problemas: Problema[]
}

/**
 * Importa as linhas para o grupo. Colunas "novas" são criadas antes; opções de
 * seleção que não existiam também. Linhas com problema na data ficam de fora.
 */
export async function importarPlanilha(
  r: RepositoriosPlanilha,
  dados: {
    grupoId: Id
    linhas: string[][]
    primeiraLinha: number
    destinos: Destino[]
    modo: ModoImportacao
    hoje: Dia
  },
): Promise<ResultadoImportacao> {
  const lerGrupo = async () => (await r.biblioteca.grupos()).find((g) => g.id === dados.grupoId)
  const colunasNovas: Id[] = []
  const destinos: Destino[] = []
  for (const d of dados.destinos) {
    if (d.tipo !== 'novo') {
      destinos.push(d)
      continue
    }
    const grupo = await lerGrupo()
    if (!grupo) break
    let campo = await criarCampo(r, grupo, { nome: d.nome, tipo: d.tipoCampo })
    if (d.unidade && campo.config.tipo === 'numero') {
      campo = { ...campo, config: { ...campo.config, unidade: d.unidade, casas: 2 } }
      await r.biblioteca.salvarCampo(campo)
    }
    colunasNovas.push(campo.id)
    destinos.push({ tipo: 'campo', campoId: campo.id })
  }

  const [espaco, campos] = await Promise.all([r.biblioteca.espaco(), r.biblioteca.campos()])
  const montado = montarImportacao({
    linhas: dados.linhas,
    primeiraLinha: dados.primeiraLinha,
    destinos,
    campos: campos.filter((c) => c.grupoId === dados.grupoId),
    modo: dados.modo,
    hoje: dados.hoje,
    novoId,
  })
  for (const c of montado.campos) await r.biblioteca.salvarCampo(c)

  const criadas: Id[] = []
  const agora = Date.now()
  for (const [i, l] of montado.linhas.entries()) {
    const planejada = l.estado === 'planejada'
    const entrada: Entrada = {
      id: novoId(),
      espacoId: espaco.id,
      grupoId: dados.grupoId,
      dia: l.dia,
      estado: l.estado,
      planejado: planejada ? l.valores : {},
      realizado: planejada ? {} : l.valores,
      inicio: l.inicio,
      fim: l.fim,
      excluida: false,
      // mantém a ordem da planilha entre linhas do mesmo dia
      criadaEm: agora + i,
      ...(r.eu ? { autorId: r.eu } : {}),
    }
    await r.entradas.salvar(entrada)
    criadas.push(entrada.id)
  }
  return { criadas, colunasNovas, problemas: montado.problemas }
}

/** Desfazer a importação: as linhas somem e as colunas criadas na hora também. */
export async function desfazerImportacao(r: RepositoriosPlanilha, res: ResultadoImportacao) {
  for (const id of res.criadas) await r.entradas.excluir(id)
  for (const id of res.colunasNovas) await r.biblioteca.excluirCampo(id)
}
