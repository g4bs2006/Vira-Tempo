import { hoje as hojeSP, type Dia } from '@/shared/lib/datas'
import { novoId } from '@/shared/lib/id'
import { periodoDoDia, progressoDasMetas, type ProgressoDaMeta } from '../domain/metas'
import { valoresPadrao } from '../domain/padroes'
import type {
  Campo,
  Entrada,
  Espaco,
  Folga,
  Grupo,
  Id,
  Periodo,
  Valor,
  Valores,
} from '../domain/tipos'
import type { RepositoriosPlanilha } from './repositorios'

export interface DadosDoDia {
  espaco: Espaco
  dia: Dia
  periodo: Periodo | undefined
  /** Grupos do período, na ordem da biblioteca. */
  fichas: Grupo[]
  repetiveis: Grupo[]
  campos: Map<Id, Campo>
  entradas: Entrada[]
  folga: Folga | undefined
}

/** É de quem está usando? Sem autor (dados antigos, exemplo) conta como meu. */
export function ehMinha(
  r: Pick<RepositoriosPlanilha, 'eu'>,
  e: Pick<Entrada, 'autorId'>,
  eu = r.eu,
): boolean {
  return !eu || !e.autorId || e.autorId === eu
}

/** Tudo o que a tela Dia precisa. */
export async function lerDia(r: RepositoriosPlanilha, dia: Dia): Promise<DadosDoDia> {
  const [espaco, grupos, campos, periodos, folgas, entradas] = await Promise.all([
    r.biblioteca.espaco(),
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.periodos.periodos(),
    r.periodos.folgas(),
    r.entradas.entradas(dia, dia),
  ])
  const periodo = periodoDoDia(periodos, dia)
  const doPeriodo = grupos.filter((g) => !periodo || periodo.grupoIds.includes(g.id))
  // ficha do dia é de cada um (decisão 0013): só a minha aparece
  const fichaIds = new Set(grupos.filter((g) => g.tipo === 'ficha').map((g) => g.id))
  const visiveis = entradas.filter((e) => !fichaIds.has(e.grupoId) || ehMinha(r, e))
  return {
    espaco,
    dia,
    periodo,
    fichas: doPeriodo.filter((g) => g.tipo === 'ficha'),
    repetiveis: doPeriodo.filter((g) => g.tipo === 'repetivel'),
    campos: new Map(campos.map((c) => [c.id, c])),
    entradas: visiveis.sort(
      (a, b) => (a.inicio ?? 1440) - (b.inicio ?? 1440) || a.criadaEm - b.criadaEm,
    ),
    folga: folgas.find((f) => f.dia === dia && (!f.pessoaId || f.pessoaId === r.eu)),
  }
}

export interface DadosDoIntervalo {
  grupos: Grupo[]
  campos: Map<Id, Campo>
  entradas: Entrada[]
  folgas: Folga[]
  /** Grupos acompanhados (em algum período): os outros não aparecem para planejar. */
  acompanhados: Set<Id>
}

/** Entradas de vários dias, para a agenda. */
export async function lerIntervalo(
  r: RepositoriosPlanilha,
  de: Dia,
  ate: Dia,
): Promise<DadosDoIntervalo> {
  const [grupos, campos, entradas, folgas, periodos] = await Promise.all([
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.entradas.entradas(de, ate),
    r.periodos.folgas(),
    r.periodos.periodos(),
  ])
  return {
    grupos,
    acompanhados: new Set(periodos.flatMap((p) => p.grupoIds)),
    campos: new Map(campos.map((c) => [c.id, c])),
    entradas,
    folgas: folgas.filter((f) => f.dia >= de && f.dia <= ate),
  }
}

export interface MetaDoDia extends ProgressoDaMeta {
  grupo: Grupo
  campo: Campo
}

/** Progresso das metas do dia, já com a dívida. */
export async function lerMetasDoDia(
  r: RepositoriosPlanilha,
  dia: Dia,
  hoje: Dia = hojeSP(),
): Promise<MetaDoDia[]> {
  const [grupos, campos, periodos, metas, folgas, inicio] = await Promise.all([
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.periodos.periodos(),
    r.periodos.metas(),
    r.periodos.folgas(),
    r.periodos.inicioDoHistorico(),
  ])
  const entradas = await r.entradas.entradas(inicio < dia ? inicio : dia, dia)
  // na ordem que a pessoa escolheu (estável: empate fica como estava)
  const ordenadas = [...metas].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
  return progressoDasMetas({
    metas: ordenadas,
    periodos,
    entradas,
    folgas,
    dia,
    hoje,
    inicioDoHistorico: inicio,
  }).flatMap((p) => {
    const grupo = grupos.find((g) => g.id === p.meta.grupoId)
    const campo = campos.find((c) => c.id === p.meta.campoId)
    return grupo && campo ? [{ ...p, grupo, campo }] : []
  })
}

/** Valores já preenchidos para registrar algo no grupo. */
export async function lerValoresPadrao(r: RepositoriosPlanilha, grupoId: Id): Promise<Valores> {
  const [grupos, campos, recentes] = await Promise.all([
    r.biblioteca.grupos(),
    r.biblioteca.campos(),
    r.entradas.recentes(grupoId, 20),
  ])
  const grupo = grupos.find((g) => g.id === grupoId)
  return grupo ? valoresPadrao(grupo, campos, recentes) : {}
}

// ——— Fechar bloco ———
// Cada ação devolve a entrada como era antes, para o Desfazer.

export async function marcarFeito(r: RepositoriosPlanilha, e: Entrada): Promise<Entrada> {
  await r.entradas.salvar({ ...e, estado: 'realizada', realizado: { ...e.planejado } })
  return e
}

export async function marcarNaoFeito(r: RepositoriosPlanilha, e: Entrada): Promise<Entrada> {
  await r.entradas.salvar({ ...e, estado: 'naofeita', realizado: {} })
  return e
}

export async function ajustarEFechar(
  r: RepositoriosPlanilha,
  e: Entrada,
  valores: Valores,
  horario?: { inicio: number | null; fim: number | null },
): Promise<Entrada> {
  await r.entradas.salvar({
    ...e,
    estado: 'realizada',
    realizado: { ...valores },
    ...(horario ?? {}),
  })
  return e
}

/**
 * Reabrir: um bloco feito (ou "não fiz") volta a ser planejado. O que foi feito
 * vira o planejado se não havia plano (registro avulso).
 */
export async function reabrir(r: RepositoriosPlanilha, e: Entrada): Promise<Entrada> {
  const planejado = Object.keys(e.planejado).length ? e.planejado : { ...e.realizado }
  await r.entradas.salvar({ ...e, estado: 'planejada', planejado, realizado: {} })
  return e
}

/** Volta a entrada para como era (Desfazer). */
export async function voltarEntrada(r: RepositoriosPlanilha, anterior: Entrada): Promise<void> {
  await r.entradas.salvar(anterior)
}

export async function registrar(
  r: RepositoriosPlanilha,
  dados: {
    grupoId: Id
    dia: Dia
    valores: Valores
    inicio: number | null
    fim: number | null
    planejar?: boolean
    /** Registrar por outra pessoa do espaço (padrão: quem está usando). */
    autorId?: Id
  },
): Promise<Entrada> {
  const autorId = dados.autorId ?? r.eu
  const [espaco, grupos] = await Promise.all([r.biblioteca.espaco(), r.biblioteca.grupos()])
  const planejar = dados.planejar ?? false
  // Ficha: uma entrada por dia. Registrar de novo completa a mesma entrada.
  if (grupos.find((g) => g.id === dados.grupoId)?.tipo === 'ficha') {
    const existente = (await r.entradas.entradas(dados.dia, dados.dia)).find(
      (e) => e.grupoId === dados.grupoId && ehMinha(r, e, autorId),
    )
    if (existente) {
      const atualizada: Entrada = {
        ...existente,
        estado: 'realizada',
        realizado: { ...existente.realizado, ...dados.valores },
      }
      await r.entradas.salvar(atualizada)
      return atualizada
    }
  }
  const entrada: Entrada = {
    id: novoId(),
    espacoId: espaco.id,
    grupoId: dados.grupoId,
    dia: dados.dia,
    estado: planejar ? 'planejada' : 'realizada',
    planejado: planejar ? { ...dados.valores } : {},
    realizado: planejar ? {} : { ...dados.valores },
    inicio: dados.inicio,
    fim: dados.fim,
    excluida: false,
    criadaEm: Date.now(),
    ...(autorId ? { autorId } : {}),
  }
  await r.entradas.salvar(entrada)
  return entrada
}

/**
 * Editar uma célula no lugar. Entrada planejada muda o planejado; as outras,
 * o realizado. Na ficha, sem entrada no dia, cria uma.
 */
export async function editarValor(
  r: RepositoriosPlanilha,
  alvo: { entrada: Entrada } | { grupoId: Id; dia: Dia },
  campoId: Id,
  valor: Valor,
): Promise<void> {
  if ('entrada' in alvo) {
    const e = alvo.entrada
    const chave = e.estado === 'planejada' ? 'planejado' : 'realizado'
    await r.entradas.salvar({ ...e, [chave]: { ...e[chave], [campoId]: valor } })
    return
  }
  await registrar(r, {
    grupoId: alvo.grupoId,
    dia: alvo.dia,
    valores: { [campoId]: valor },
    inicio: null,
    fim: null,
  })
}

export async function editarHorario(
  r: RepositoriosPlanilha,
  e: Entrada,
  horario: { inicio: number | null; fim: number | null },
) {
  await r.entradas.salvar({ ...e, ...horario })
}

/** Salva uma entrada editada por inteiro (Folha de edição). */
export async function editarEntrada(r: RepositoriosPlanilha, e: Entrada) {
  await r.entradas.salvar(e)
}

export async function excluirEntrada(r: RepositoriosPlanilha, id: Id) {
  await r.entradas.excluir(id)
}

export async function restaurarEntrada(r: RepositoriosPlanilha, id: Id) {
  await r.entradas.restaurar(id)
}
